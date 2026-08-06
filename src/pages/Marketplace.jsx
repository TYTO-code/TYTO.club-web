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
import { Shield, User, Users, Coins, Sparkles, ShoppingCart, PlusCircle, X, Loader2, Search } from 'lucide-react';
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
        loadingListings && setLoadingListings(false);
      },
      (error) => {
        console.error('Erro ao carregar pedidos:', error);
        setLoadingListings(false);
      }
    );

    return () => unsubscribe();
  }, [loadingListings]);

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
    const counts = { total: listings.length, open: 0, mine: 0 };
    listings.forEach((item) => {
      if (item.status === 'OPEN') counts.open += 1;
      if (currentUser && item.requesterId === currentUser.uid) counts.mine += 1;
    });
    return counts;
  }, [listings, currentUser]);

  const handleOpenRequestModal = () => {
    if (!currentUser) {
      alert(t.marketplace.needLogin);
      return;
    }
    setRequestForm({ name: '', description: '', scope: 'PERSONAL', category: 'Infraestrutura', price: '' });
    setIsRequestModalOpen(true);
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (!currentUser) return alert(t.marketplace.needLoginAct);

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
      await addDoc(collection(db, 'marketplaceListings'), {
        listingType: 'REQUEST',
        resourceName,
        resourceDescription,
        resourceScope: requestForm.scope,
        resourceCategory,
        priceInDracmas: price,
        requesterId: currentUser.uid,
        requesterName: currentUser.displayName || userData?.name || 'Membro',
        status: 'OPEN',
        createdAt: serverTimestamp(),
      });

      alert(t.marketplace.createSuccess);
      setIsRequestModalOpen(false);
    } catch (error) {
      console.error(error);
      alert(t.marketplace.createFailure);
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setRequestForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAcceptRequest = async (listing) => {
    if (!currentUser) return alert(t.marketplace.needLoginAccept);
    if (currentUser.uid === listing.requesterId) return alert(t.marketplace.cannotAcceptOwn);

    setProcessingId(listing.id);
    try {
      await updateDoc(doc(db, 'marketplaceListings', listing.id), {
        status: 'PENDING_PAYMENT',
        sellerId: currentUser.uid,
        sellerName: currentUser.displayName || userData?.name || 'Vendedor',
        acceptedAt: serverTimestamp(),
      });
      alert(t.marketplace.acceptRequestSuccess);
    } catch (error) {
      console.error(error);
      alert(t.marketplace.acceptRequestFailure);
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancelRequest = async (listing) => {
    if (currentUser?.uid !== listing.requesterId) return;
    setProcessingId(listing.id);
    try {
      await updateDoc(doc(db, 'marketplaceListings', listing.id), {
        status: 'CANCELLED',
        cancelledAt: serverTimestamp(),
      });
      alert(t.marketplace.cancelRequestSuccess);
    } catch (error) {
      console.error(error);
    } finally {
      setProcessingId(null);
    }
  };

  const handlePayForRequest = async (listing) => {
    if (userBalance < listing.priceInDracmas) return alert(t.marketplace.insufficientDracmas);
    setProcessingId(listing.id);

    try {
      await runTransaction(db, async (transaction) => {
        const buyerRef = doc(db, 'users', currentUser.uid);
        const sellerRef = doc(db, 'users', listing.sellerId);
        
        transaction.update(buyerRef, { dracmas: increment(-listing.priceInDracmas) });
        if (listing.sellerId) {
          transaction.update(sellerRef, { dracmas: increment(listing.priceInDracmas) });
        }
        transaction.update(doc(db, 'marketplaceListings', listing.id), {
          status: 'COMPLETED',
          completedAt: serverTimestamp(),
        });
      });
      alert(t.marketplace.confirmPayment);
    } catch (error) {
      console.error(error);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20"></div>

      <Navbars />

      <main className="container mx-auto px-4 py-12 flex flex-col items-center">
        <div className="w-full max-w-6xl space-y-8">

          {/* Header */}
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-black tracking-tighter uppercase text-white">Mercado</h1>
              <p className="text-slate-400 text-sm mt-1">Peça recursos ou atenda solicitações da comunidade.</p>
            </div>

            <div className="flex items-center gap-4 flex-wrap">
              <button
                onClick={handleOpenRequestModal}
                className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-xs uppercase tracking-wider py-4 px-6 rounded-2xl flex items-center gap-2 shadow-[0_0_25px_rgba(6,182,212,0.4)] transition-all transform hover:-translate-y-0.5"
              >
                <PlusCircle className="h-4 w-4" strokeWidth={3} /> Pedir Recurso
              </button>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col items-center min-w-[100px]">
                <span className="text-[10px] font-black uppercase text-slate-500">Saldo</span>
                <span className="text-sm font-black text-yellow-500 uppercase flex items-center gap-1">
                  <Coins className="h-4 w-4" />
                  {loadingUserData ? '...' : userBalance.toLocaleString('pt-BR')} Ð
                </span>
              </div>
            </div>
          </header>

          {/* Cards de Resumo */}
          <section className="grid gap-4 grid-cols-1 sm:grid-cols-3">
            <article className="rounded-xl bg-slate-900/50 border border-white/5 p-5">
              <p className="text-xs uppercase tracking-widest text-slate-500 font-mono">Pedidos ativos</p>
              <p className="mt-2 text-3xl font-black text-slate-100">{listings.filter((i) => i.status !== 'CANCELLED').length}</p>
            </article>
            <article className="rounded-xl bg-slate-900/50 border border-white/5 p-5">
              <p className="text-xs uppercase tracking-widest text-slate-500 font-mono">Pedidos aguardando</p>
              <p className="mt-2 text-3xl font-black text-slate-100">{summary.open}</p>
            </article>
            <article className="rounded-xl bg-slate-900/50 border border-white/5 p-5">
              <p className="text-xs uppercase tracking-widest text-slate-500 font-mono">Meus pedidos</p>
              <p className="mt-2 text-3xl font-black text-slate-100">{summary.mine}</p>
            </article>
          </section>

          {/* Filtros e Busca */}
          <section className="flex flex-col lg:flex-row gap-4 bg-white/5 border border-white/10 p-4 rounded-xl items-stretch lg:items-center justify-between">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 overflow-hidden">
              {/* Escopo */}
              <div className="flex bg-black/20 p-1 rounded-lg border border-white/10 shrink-0">
                {Object.keys(SCOPE_LABELS).map((scope) => (
                  <button
                    key={scope}
                    onClick={() => setScopeFilter(scope)}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold uppercase transition ${
                      scopeFilter === scope ? 'bg-white/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {SCOPE_LABELS[scope]}
                  </button>
                ))}
              </div>

              {/* Statuses */}
              <div className="flex bg-black/20 p-1 rounded-lg border border-white/10 overflow-x-auto max-w-full no-scrollbar">
                {['ALL', 'OPEN', 'IN_NEGOTIATION', 'PENDING_PAYMENT', 'COMPLETED', 'CANCELLED'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold uppercase transition whitespace-nowrap ${
                      statusFilter === status ? 'bg-white/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {status === 'ALL' ? 'Todos' : status === 'OPEN' ? 'Abertos' : status === 'IN_NEGOTIATION' ? 'Negociação' : status === 'PENDING_PAYMENT' ? 'Pagamento' : status === 'COMPLETED' ? 'Concluídos' : 'Cancelados'}
                  </button>
                ))}
              </div>
            </div>

            {/* Busca */}
            <div className="relative w-full lg:max-w-xs">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 h-4 w-4" />
              <input
                type="search"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Buscar pedido..."
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-11 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50 transition-all"
              />
            </div>
          </section>

          {/* Grid de Itens */}
          {loadingListings ? (
            <div className="py-20 flex items-center justify-center text-slate-500 font-mono gap-2 text-xs uppercase tracking-widest">
              <Loader2 className="animate-spin h-4 w-4 text-cyan-500" /> Carregando marketplace...
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="p-12 rounded-xl bg-slate-900/20 border border-white/5 border-dashed text-center text-slate-500 font-mono">
              <p className="text-sm font-bold uppercase tracking-wider text-slate-300">Nenhum pedido encontrado.</p>
              <p className="mt-1 text-xs text-slate-500">Experimente alterar os filtros aplicados.</p>
            </div>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredListings.map((item) => {
                const isRequester = currentUser?.uid === item.requesterId;
                const isSeller = currentUser?.uid === item.sellerId;
                const canAccept = currentUser && !isRequester && item.status === 'OPEN';
                const canPay = currentUser && isRequester && ['PENDING_PAYMENT', 'IN_NEGOTIATION'].includes(item.status);
                const canCancel = currentUser && isRequester && ['OPEN', 'PENDING_PAYMENT', 'IN_NEGOTIATION'].includes(item.status);

                return (
                  <div key={item.id} className="p-5 rounded-xl border border-white/10 bg-white/5 hover:border-cyan-500/50 hover:bg-white/[0.07] transition-all flex flex-col justify-between gap-5">
                    <div>
                      <div className="flex justify-between items-center gap-3 mb-4">
                        <span className="flex items-center gap-1 text-[10px] uppercase font-black tracking-widest px-2 py-1 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                          <Sparkles className="h-3 w-3" /> Pedido
                        </span>
                        <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-md ${
                          item.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          item.status === 'PENDING_PAYMENT' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                          item.status === 'IN_NEGOTIATION' ? 'bg-violet-500/10 text-violet-300 border border-violet-500/20' :
                          item.status === 'CANCELLED' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-white/5 text-slate-300 border border-white/10'
                        }`}>
                          {STATUS_LABELS[item.status] || 'Em espera'}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-white mb-1 line-clamp-1">{item.resourceName}</h3>
                      <p className="text-slate-400 text-xs mb-4 line-clamp-2 h-9">{item.resourceDescription}</p>

                      <div className="grid gap-2 grid-cols-2 text-xs text-slate-300 bg-black/20 rounded-xl p-3 border border-white/5">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-cyan-400 shrink-0" />
                          <div>
                            <p className="text-slate-500 text-[10px]">Solicitante</p>
                            <p className="font-medium truncate max-w-[100px]">{item.requesterName || 'Membro'}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Coins className="h-4 w-4 text-yellow-500 shrink-0" />
                          <div>
                            <p className="text-slate-500 text-[10px]">Valor</p>
                            <p className="font-semibold text-yellow-500">{item.priceInDracmas} Ð</p>
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-2 grid-cols-2 mt-2 text-xs text-slate-300 bg-black/20 rounded-xl p-3 border border-white/5">
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-cyan-400 shrink-0" />
                          <div>
                            <p className="text-slate-500 text-[10px]">Escopo</p>
                            <p className="font-medium">{item.resourceScope === 'TEAM' ? 'Equipe' : 'Pessoal'}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-cyan-400 shrink-0" />
                          <div>
                            <p className="text-slate-500 text-[10px]">Categoria</p>
                            <p className="font-medium truncate max-w-[100px]">{item.resourceCategory || 'Geral'}</p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex justify-between items-center text-[11px] text-slate-500 px-1 font-mono">
                        <span>Criado: {formatDate(item.createdAt).split(',')[0]}</span>
                        <span className="truncate max-w-[150px]">Seller: {item.sellerName || '—'}</span>
                      </div>
                    </div>

                    <div className="border-t border-white/10 pt-4 flex items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-500 italic">
                        {isSeller ? 'Você está atendendo.' : isRequester ? 'Seu pedido.' : 'Disponível.'}
                      </div>

                      <div className="flex gap-2">
                        {canAccept && (
                          <button
                            onClick={() => handleAcceptRequest(item)}
                            disabled={processingId === item.id}
                            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 transition text-white px-3 py-2 rounded-xl text-xs font-bold uppercase disabled:opacity-50"
                          >
                            {processingId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShoppingCart className="h-3 w-3" />}
                            Atender
                          </button>
                        )}
                        {canPay && (
                          <button
                            onClick={() => handlePayForRequest(item)}
                            disabled={processingId === item.id}
                            className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 transition text-white px-3 py-2 rounded-xl text-xs font-bold uppercase disabled:opacity-50"
                          >
                            {processingId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Coins className="h-3 w-3" />}
                            Pagar
                          </button>
                        )}
                        {canCancel && (
                          <button
                            onClick={() => handleCancelRequest(item)}
                            disabled={processingId === item.id}
                            className="flex items-center gap-1 bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/20 transition px-3 py-2 rounded-xl text-xs font-bold uppercase disabled:opacity-50"
                          >
                            <X className="h-3 w-3" /> Cancelar
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Modal */}
          {isRequestModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
              <div className="w-full max-w-xl rounded-2xl border border-cyan-500/20 bg-[#08101f] shadow-[0_0_50px_rgba(6,182,212,0.15)]">
                <div className="flex items-center justify-between border-b border-white/10 p-5">
                  <div className="flex gap-3 items-center">
                    <div className="bg-cyan-500/10 p-2.5 rounded-xl border border-cyan-500/20">
                      <Sparkles className="h-6 w-6 text-cyan-400" />
                    </div>
                    <div>
                      <h2 className="text-lg font-black uppercase tracking-wider text-white">Pedir recurso especial</h2>
                      <p className="text-slate-400 text-xs mt-0.5">Ex.: servidor, consultoria ou infraestrutura extra.</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsRequestModalOpen(false)}
                    disabled={isSubmittingRequest}
                    aria-label="Fechar modal"
                    className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleCreateRequest} className="space-y-5 p-5">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Recurso desejado</label>
                    <input
                      type="text"
                      name="name"
                      value={requestForm.name}
                      onChange={handleInputChange}
                      placeholder="Ex: Servidor para reunião da equipe"
                      required
                      className="w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none transition-colors focus:border-cyan-500/50 placeholder-slate-600"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Descrição</label>
                    <textarea
                      name="description"
                      value={requestForm.description}
                      onChange={handleInputChange}
                      placeholder="Descreva o que você precisa detalhadamente..."
                      required
                      rows="3"
                      className="w-full resize-none rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none transition-colors focus:border-cyan-500/50 placeholder-slate-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Escopo</label>
                      <div className="flex bg-black/30 p-1 rounded-lg border border-white/10">
                        {['PERSONAL', 'TEAM'].map((scopeOption) => (
                          <button
                            type="button"
                            key={scopeOption}
                            onClick={() => setRequestForm((prev) => ({ ...prev, scope: scopeOption }))}
                            className={`flex-1 flex items-center justify-center gap-1 px-2 py-2 rounded-md text-[11px] font-bold uppercase transition ${
                              requestForm.scope === scopeOption ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {scopeOption === 'TEAM' ? <Users className="h-3 w-3" /> : <User className="h-3 w-3" />}
                            {scopeOption === 'PERSONAL' ? 'Pessoal' : 'Equipe'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Categoria</label>
                      <select
                        name="category"
                        value={requestForm.category}
                        onChange={handleInputChange}
                        className="w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none focus:border-cyan-500/50"
                      >
                        {CATEGORY_OPTIONS.map((option) => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Preço (Dracmas)</label>
                      <div className="relative">
                        <Coins className="absolute left-3 top-1/2 -translate-y-1/2 text-yellow-500 h-4 w-4" />
                        <input
                          type="number"
                          name="price"
                          value={requestForm.price}
                          onChange={handleInputChange}
                          placeholder="500"
                          min="1"
                          required
                          className="w-full pl-9 pr-3 rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none focus:border-cyan-500/50 placeholder-slate-600"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => setIsRequestModalOpen(false)}
                      disabled={isSubmittingRequest}
                      className="rounded-lg border border-white/10 px-5 py-3 text-xs font-bold uppercase text-slate-400 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingRequest}
                      className="flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-xs font-black uppercase text-slate-950 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSubmittingRequest ? (
                        <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Enviando...</>
                      ) : (
                        'Criar pedido'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}