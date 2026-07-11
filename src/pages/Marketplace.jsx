import React, { useState, useEffect, useMemo } from 'react';
import { db, auth } from '../services/firebase';
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  runTransaction,
  addDoc,
  increment,
  serverTimestamp,
} from 'firebase/firestore';
import { Shield, User, Users, Coins, Sparkles, ShoppingCart, PlusCircle, X, Loader2, BadgeCheck, Search } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { useUserData } from '../hooks/useUserData';
import { useTranslation } from '../hooks/useTranslation';

const STATUS_LABELS = {
  OPEN: 'Aguardando vendedor',
  IN_NEGOTIATION: 'Em negociação',
  PENDING_PAYMENT: 'Aguardando pagamento',
  COMPLETED: 'Concluído',
  CANCELLED: 'Cancelado',
};

const SCOPE_LABELS = {
  ALL: 'Todos',
  PERSONAL: 'Pessoal',
  TEAM: 'Equipe',
};

const CATEGORY_OPTIONS = ['Infraestrutura', 'Suporte', 'Ferramenta', 'Outro'];

const formatDate = (timestamp) => {
  if (!timestamp) return '—';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function Marketplace() {
  const { t } = useTranslation();
  const [listings, setListings] = useState([]);
  const [scopeFilter, setScopeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [loadingListings, setLoadingListings] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [requestForm, setRequestForm] = useState({
    name: '',
    description: '',
    scope: 'PERSONAL',
    category: 'Infraestrutura',
    price: '',
  });
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  const { userData, loading: loadingUserData } = useUserData();
  const statusLabels = {
    OPEN: t.marketplace.waitingSeller,
    IN_NEGOTIATION: t.marketplace.inNegotiation,
    PENDING_PAYMENT: t.marketplace.pendingPayment,
    COMPLETED: t.marketplace.completed,
    CANCELLED: t.marketplace.cancelled,
  };
  const scopeLabels = {
    ALL: t.marketplace.all,
    PERSONAL: t.marketplace.personal,
    TEAM: t.marketplace.team,
  };
  const categoryOptions = [
    t.marketplace.infrastructure,
    t.marketplace.support,
    t.marketplace.tool,
    t.marketplace.other,
  ];
  const userBalance = userData?.dracmas ?? 0;
  const currentUser = auth.currentUser;

  useEffect(() => {
    const listingsRef = collection(db, 'marketplaceListings');
    const q = query(
      listingsRef,
      where('listingType', '==', 'REQUEST'),
      where('status', 'in', ['OPEN', 'IN_NEGOTIATION', 'PENDING_PAYMENT'])
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
        setListings(items);
        setLoadingListings(false);
      },
      (error) => {
        console.error('Erro ao carregar pedidos:', error);
        setLoadingListings(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const normalizedSearch = searchKeyword.trim().toLowerCase();

  const filteredListings = useMemo(
    () => listings.filter((item) => {
      const byScope = scopeFilter === 'ALL' || item.resourceScope === scopeFilter;
      const byStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const bySearch =
        !normalizedSearch ||
        item.resourceName?.toLowerCase().includes(normalizedSearch) ||
        item.resourceDescription?.toLowerCase().includes(normalizedSearch) ||
        item.requesterName?.toLowerCase().includes(normalizedSearch) ||
        item.resourceCategory?.toLowerCase().includes(normalizedSearch);

      return byScope && byStatus && bySearch;
    }),
    [listings, scopeFilter, statusFilter, normalizedSearch]
  );

  const summary = useMemo(() => {
    const counts = {
      total: listings.length,
      open: 0,
      negotiation: 0,
      pending: 0,
      completed: 0,
      cancelled: 0,
      mine: 0,
    };

    listings.forEach((item) => {
      if (item.status === 'OPEN') counts.open += 1;
      if (item.status === 'IN_NEGOTIATION') counts.negotiation += 1;
      if (item.status === 'PENDING_PAYMENT') counts.pending += 1;
      if (item.status === 'COMPLETED') counts.completed += 1;
      if (item.status === 'CANCELLED') counts.cancelled += 1;
      if (currentUser && item.requesterId === currentUser.uid) counts.mine += 1;
    });

    return counts;
  }, [listings, currentUser]);

  const handleOpenRequestModal = () => {
    if (!currentUser) {
      alert(t.marketplace.needLogin);
      return;
    }

    setRequestForm({
      name: '',
      description: '',
      scope: 'PERSONAL',
      price: '',
    });
    setIsRequestModalOpen(true);
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();

    if (!currentUser) {
      alert(t.marketplace.needLoginAct);
      return;
    }

    const price = Number(requestForm.price);
    const resourceName = requestForm.name.trim();
    const resourceDescription = requestForm.description.trim();
    const resourceCategory = requestForm.category.trim();

    if (!resourceName || !resourceDescription || !resourceCategory || !Number.isFinite(price) || price <= 0) {
      alert(t.marketplace.invalidRequest);
      return;
    }

    setIsSubmittingRequest(true);

    try {
      const listingsRef = collection(db, 'marketplaceListings');
      await addDoc(listingsRef, {
        listingType: 'REQUEST',
        resourceName,
        resourceDescription,
        resourceScope: requestForm.scope,
        priceInDracmas: price,
        requesterId: currentUser.uid,
        requesterName: currentUser.displayName || userData?.name || 'Membro',
        status: 'OPEN',
        createdAt: serverTimestamp(),
      });

      alert(t.marketplace.createSuccess);
      setIsRequestModalOpen(false);
      setRequestForm({
        name: '',
        description: '',
        scope: 'PERSONAL',
        category: 'Infraestrutura',
        price: '',
      });
    } catch (error) {
      console.error('Erro ao criar pedido:', error);
      const message = error?.code === 'permission-denied'
        ? t.marketplace.createPermissionDenied
        : t.marketplace.createFailure;
      alert(message);
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setRequestForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAcceptRequest = async (listing) => {
    if (!currentUser) {
      alert(t.marketplace.needLoginAccept);
      return;
    }

    if (currentUser.uid === listing.requesterId) {
      alert(t.marketplace.cannotAcceptOwn);
      return;
    }

    setProcessingId(listing.id);

    try {
      const listingRef = doc(db, 'marketplaceListings', listing.id);
      await updateDoc(listingRef, {
        status: 'PENDING_PAYMENT',
        sellerId: currentUser.uid,
        sellerName: currentUser.displayName || userData?.name || t.marketplace.memberPlaceholder,
        acceptedAt: serverTimestamp(),
      });

      alert(t.marketplace.acceptRequestSuccess);
    } catch (error) {
      console.error('Erro ao aceitar pedido:', error);
      alert(t.marketplace.acceptRequestFailure);
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancelRequest = async (listing) => {
    if (!currentUser) {
      alert(t.marketplace.cancelRequestNeedLogin);
      return;
    }

    if (currentUser.uid !== listing.requesterId) {
      alert(t.marketplace.cancelRequestUnauthorized);
      return;
    }

    if (!['OPEN', 'IN_NEGOTIATION', 'PENDING_PAYMENT'].includes(listing.status)) {
      alert(t.marketplace.cancelRequestBlocked);
      return;
    }

    setProcessingId(listing.id);

    try {
      const listingRef = doc(db, 'marketplaceListings', listing.id);
      await updateDoc(listingRef, {
        status: 'CANCELLED',
        cancelledAt: serverTimestamp(),
      });

      alert(t.marketplace.cancelRequestSuccess);
    } catch (error) {
      console.error('Erro ao cancelar pedido:', error);
      alert(t.marketplace.cancelRequestFailure);
    } finally {
      setProcessingId(null);
    }
  };

  const handlePayForRequest = async (listing) => {
    if (!currentUser) {
      alert(t.marketplace.needToLogin);
      return;
    }

    if (loadingUserData) {
      alert(t.marketplace.awaitingPayment);
      return;
    }

    if (currentUser.uid !== listing.requesterId) {
      alert(t.marketplace.onlyRequesterCanPay);
      return;
    }

    if (userBalance < listing.priceInDracmas) {
      alert(t.marketplace.insufficientDracmas);
      return;
    }

    setProcessingId(listing.id);

    const buyerRef = doc(db, 'users', currentUser.uid);
    const listingRef = doc(db, 'marketplaceListings', listing.id);
    const sellerRef = listing.sellerId ? doc(db, 'users', listing.sellerId) : null;
    const transactionRef = doc(collection(db, 'transactions'));

    try {
      await runTransaction(db, async (transaction) => {
        const buyerSnapshot = await transaction.get(buyerRef);
        const currentBuyerBalance = Number(buyerSnapshot.exists() ? buyerSnapshot.data()?.dracmas || 0 : 0);

        if (currentBuyerBalance < listing.priceInDracmas) {
          throw new Error('Saldo insuficiente');
        }

        if (sellerRef) {
          const sellerSnapshot = await transaction.get(sellerRef);
          if (sellerSnapshot.exists()) {
            transaction.update(sellerRef, { dracmas: increment(listing.priceInDracmas) });
          }
        }

        transaction.update(buyerRef, { dracmas: increment(-listing.priceInDracmas) });
        transaction.update(listingRef, {
          status: 'COMPLETED',
          completedAt: serverTimestamp(),
        });
        transaction.set(transactionRef, {
          buyerId: currentUser.uid,
          sellerId: listing.sellerId || 'OFFICIAL',
          listingId: listing.id,
          amountPaid: listing.priceInDracmas,
          resourceName: listing.resourceName,
          resourceScope: listing.resourceScope,
          createdAt: serverTimestamp(),
        });
      });

      alert(t.marketplace.confirmPayment);
    } catch (error) {
      console.error('Erro ao confirmar pagamento:', error);
      if (error.message === 'Saldo insuficiente') {
        alert(t.marketplace.insufficientDracmas);
      } else {
        alert(t.marketplace.paymentFailure);
      }
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-6">
      <Navbars />

      <header className="flex flex-col md:flex-row justify-between items-center bg-slate-800 p-6 rounded-2xl border border-slate-700 mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-wide text-indigo-400">Marketplace do Clube</h1>
          <p className="text-slate-400 text-sm mt-1">Membros pedem recursos especiais e vendedores do clube podem atender esses pedidos.</p>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 px-4 py-2 rounded-xl">
            <Coins className="text-amber-400 h-6 w-6 animate-pulse" />
            <span className="text-xl font-bold text-amber-400">
              {loadingUserData ? '...' : userBalance}
              <span className="text-xs ml-1">Dracmas</span>
            </span>
          </div>

          <button
            onClick={handleOpenRequestModal}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 transition px-4 py-2 rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/20"
          >
            <PlusCircle className="h-4 w-4" /> Pedir Recurso
          </button>
        </div>
      </header>

      <section className="grid gap-4 mb-6 md:grid-cols-3">
        <article className="rounded-3xl border border-slate-700/70 bg-slate-800/70 p-5">
          <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Pedidos ativos</p>
          <p className="mt-4 text-4xl font-bold text-slate-100">{listings.filter((item) => item.status !== 'CANCELLED').length}</p>
          <p className="mt-2 text-sm text-slate-400">Inclui pedidos abertos, em negociação e aguardando pagamento.</p>
        </article>

        <article className="rounded-3xl border border-slate-700/70 bg-slate-800/70 p-5">
          <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Pedidos aguardando</p>
          <p className="mt-4 text-4xl font-bold text-slate-100">{summary.open}</p>
          <p className="mt-2 text-sm text-slate-400">Pedidos disponíveis para vendedores do clube.</p>
        </article>

        <article className="rounded-3xl border border-slate-700/70 bg-slate-800/70 p-5">
          <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Meus pedidos</p>
          <p className="mt-4 text-4xl font-bold text-slate-100">{summary.mine}</p>
          <p className="mt-2 text-sm text-slate-400">Pedidos criados por você no marketplace.</p>
        </article>
      </section>

      <section className="flex flex-col gap-4 mb-6 md:flex-row md:items-center md:justify-between bg-slate-800/50 p-4 rounded-xl border border-slate-700/60">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-700">
            {Object.keys(SCOPE_LABELS).map((scope) => (
              <button
                key={scope}
                onClick={() => setScopeFilter(scope)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                  scopeFilter === scope ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {SCOPE_LABELS[scope]}
              </button>
            ))}
          </div>

          <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-700 overflow-x-auto">
            {['ALL', 'OPEN', 'IN_NEGOTIATION', 'PENDING_PAYMENT', 'COMPLETED', 'CANCELLED'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition whitespace-nowrap ${
                  statusFilter === status ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {status === 'ALL'
                  ? 'Todos'
                  : status === 'OPEN'
                  ? 'Abertos'
                  : status === 'IN_NEGOTIATION'
                  ? 'Negociação'
                  : status === 'PENDING_PAYMENT'
                  ? 'Pagamento'
                  : status === 'COMPLETED'
                  ? 'Concluídos'
                  : 'Cancelados'}
              </button>
            ))}
          </div>
        </div>

        <div className="relative max-w-sm w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 h-4 w-4" />
          <input
            type="search"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="Buscar pedido, recurso ou membro"
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
          />
        </div>
      </section>

      {loadingListings ? (
        <div className="text-center py-20 text-slate-400">Carregando pedidos do marketplace...</div>
      ) : filteredListings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-800/60 p-10 text-center text-slate-400">
          <p className="text-lg font-semibold text-slate-200">Nenhum pedido aberto no momento.</p>
          <p className="mt-2 text-sm">Seja o primeiro a pedir um recurso especial para o clube.</p>
        </div>
      ) : (
        <main className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredListings.map((item) => {
            const isRequester = currentUser?.uid === item.requesterId;
            const isSeller = currentUser?.uid === item.sellerId;
            const canAccept = currentUser && !isRequester && item.status === 'OPEN';
            const canPay = currentUser && isRequester && ['PENDING_PAYMENT', 'IN_NEGOTIATION'].includes(item.status);
            const canCancel = currentUser && isRequester && ['OPEN', 'PENDING_PAYMENT', 'IN_NEGOTIATION'].includes(item.status);

            return (
              <div
                key={item.id}
                className="bg-slate-800 border border-slate-700 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex justify-between items-start gap-3 mb-4">
                    <span className="flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded-md bg-sky-500/10 text-sky-400 border border-sky-500/20">
                      <Sparkles className="h-3 w-3" /> Pedido de recurso
                    </span>
                    <span className={`text-[10px] font-medium px-2 py-1 rounded-md ${
                      item.status === 'COMPLETED'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : item.status === 'PENDING_PAYMENT'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : item.status === 'IN_NEGOTIATION'
                        ? 'bg-violet-500/10 text-violet-300 border border-violet-500/20'
                        : item.status === 'CANCELLED'
                        ? 'bg-red-500/10 text-red-300 border border-red-500/20'
                        : 'bg-slate-700 text-slate-300'
                    }`}>
                      {STATUS_LABELS[item.status] || 'Em espera'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-100 mb-1">{item.resourceName}</h3>
                  <p className="text-slate-400 text-sm mb-4">{item.resourceDescription}</p>

                  <div className="grid gap-3 sm:grid-cols-2 text-sm text-slate-300 bg-slate-900/70 rounded-xl px-3 py-3">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-indigo-400" />
                      <div>
                        <p className="text-slate-400 text-xs">Solicitante</p>
                        <p>{item.requesterName || 'Membro'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Coins className="h-4 w-4 text-amber-400" />
                      <div>
                        <p className="text-slate-400 text-xs">Valor</p>
                        <p>{item.priceInDracmas} Dracmas</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 mt-3 text-sm text-slate-300 bg-slate-900/70 rounded-xl px-3 py-3">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-cyan-400" />
                      <div>
                        <p className="text-slate-400 text-xs">Escopo</p>
                        <p>{item.resourceScope === 'TEAM' ? 'Equipe' : 'Pessoal'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-fuchsia-400" />
                      <div>
                        <p className="text-slate-400 text-xs">Categoria</p>
                        <p>{item.resourceCategory || 'Geral'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2 text-xs text-slate-400">
                    <div className="rounded-xl bg-slate-900/70 p-3">
                      <p className="font-semibold text-slate-300">Criado em</p>
                      <p>{formatDate(item.createdAt)}</p>
                    </div>
                    <div className="rounded-xl bg-slate-900/70 p-3">
                      <p className="font-semibold text-slate-300">Vendedor</p>
                      <p>{item.sellerName || 'Ainda não definido'}</p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-700/60 pt-4 flex flex-col gap-3">
                  <div className="flex flex-wrap gap-2 text-xs text-slate-400">
                    <span className="px-2 py-1 rounded-full bg-slate-700 text-slate-200">{item.resourceScope === 'TEAM' ? 'Pedido de equipe' : 'Pedido pessoal'}</span>
                    <span className="px-2 py-1 rounded-full bg-slate-700 text-slate-200">{STATUS_LABELS[item.status] || 'Em espera'}</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-500">
                      {isSeller
                        ? 'Você está atendendo este pedido.'
                        : isRequester
                        ? item.status === 'COMPLETED'
                          ? 'Pedido concluído.'
                          : 'Você iniciou este pedido.'
                        : 'Este pedido está aberto para o clube.'}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {canAccept ? (
                        <button
                          onClick={() => handleAcceptRequest(item)}
                          disabled={processingId === item.id}
                          className="flex items-center gap-1.5 bg-slate-700 hover:bg-emerald-600 transition text-slate-100 px-3 py-2 rounded-xl text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {processingId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShoppingCart className="h-3.5 w-3.5" />}
                          Atender pedido
                        </button>
                      ) : canPay ? (
                        <button
                          onClick={() => handlePayForRequest(item)}
                          disabled={processingId === item.id}
                          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 transition text-white px-3 py-2 rounded-xl text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {processingId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Coins className="h-3.5 w-3.5" />}
                          Pagar e confirmar
                        </button>
                      ) : null}

                      {canCancel && (
                        <button
                          onClick={() => handleCancelRequest(item)}
                          disabled={processingId === item.id}
                          className="flex items-center gap-1.5 bg-red-600 hover:bg-red-500 transition text-white px-3 py-2 rounded-xl text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {processingId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                          Cancelar pedido
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </main>
      )}

      {isRequestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-800 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden relative p-8">
            <button
              onClick={() => setIsRequestModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-full bg-slate-700 hover:bg-slate-600 transition"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-6 flex gap-3 items-center">
              <div className="bg-indigo-500/10 p-3 rounded-2xl border border-indigo-500/20">
                <Sparkles className="h-7 w-7 text-indigo-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-indigo-400">Pedir recurso especial</h2>
                <p className="text-slate-400 text-sm mt-0.5">Ex.: servidor, espaço extra, consultoria ou outro suporte.</p>
              </div>
            </div>

            <form onSubmit={handleCreateRequest} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-1.5">Recurso desejado</label>
                <input
                  type="text"
                  name="name"
                  value={requestForm.name}
                  onChange={handleInputChange}
                  placeholder="Ex: Servidor para reunião da equipe"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-700 border border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-1.5">Descrição</label>
                <textarea
                  name="description"
                  value={requestForm.description}
                  onChange={handleInputChange}
                  placeholder="Descreva o que você precisa e como o recurso ajudará o clube."
                  required
                  rows="3"
                  className="w-full px-4 py-3 rounded-xl bg-slate-700 border border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 resize-none"
                />
              </div>

              <div className="flex flex-col md:flex-row gap-6">
                <div className="w-full md:w-1/2">
                  <label className="block text-sm font-semibold text-slate-300 mb-1.5">Escopo</label>
                  <div className="flex bg-slate-700 p-1 rounded-xl border border-slate-600">
                    {['PERSONAL', 'TEAM'].map((scopeOption) => (
                      <button
                        type="button"
                        key={scopeOption}
                        onClick={() => setRequestForm((prev) => ({ ...prev, scope: scopeOption }))}
                        className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                          requestForm.scope === scopeOption ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {scopeOption === 'TEAM' ? <Users className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
                        {scopeOption === 'PERSONAL' ? 'Pessoal' : 'Equipe'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="w-full md:w-1/2">
                  <label className="block text-sm font-semibold text-slate-300 mb-1.5">Categoria</label>
                  <select
                    name="category"
                    value={requestForm.category}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 rounded-xl bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                  >
                    {CATEGORY_OPTIONS.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </div>

                <div className="w-full md:w-1/2">
                  <label className="block text-sm font-semibold text-slate-300 mb-1.5">Valor em Dracmas</label>
                  <div className="relative">
                    <Coins className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-500 h-5 w-5" />
                    <input
                      type="number"
                      name="price"
                      value={requestForm.price}
                      onChange={handleInputChange}
                      placeholder="Ex: 500"
                      min="1"
                      required
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-700 border border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-700 flex justify-end gap-4 mt-6">
                <button
                  type="button"
                  onClick={() => setIsRequestModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-slate-300 hover:text-white bg-slate-700 hover:bg-slate-600 font-semibold transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRequest}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmittingRequest ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Enviando...</>
                  ) : (
                    <>Criar pedido</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}