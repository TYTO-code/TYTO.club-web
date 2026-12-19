import { formatDracmas } from '../utils/dracmas';
import React, { useState, useEffect, useMemo } from 'react';
import { db, auth } from '../services/firebase';
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { Shield, User, Users, Coins, Sparkles, ShoppingCart, PlusCircle, X, Loader2, Search, Repeat, Store, Handshake, Trash2 } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import SnowEffect from '../components/SnowEffect';
import { useUserData } from '../hooks/useUserData';
import { useNationalPots } from '../hooks/useNationalPots';
import { transferDracmas } from '../services/economyService';
import { createNotificationsForUsers } from '../services/notificationService';
import { proposeNationalMarketplacePurchase } from '../services/nationalMintRequestService';
import { useAlertModal } from '../components/AlertModalProvider';
import { canDeleteOffer } from '../utils/marketplace';
import CreateListingModal from '../components/marketplace/CreateListingModal';
import CheckoutModal from '../components/marketplace/CheckoutModal';

const REQUEST_STATUS_LABELS = {
  OPEN: 'Aguardando vendedor',
  PENDING_PAYMENT: 'Aguardando pagamento',
  COMPLETED: 'Concluído',
  CANCELLED: 'Cancelado',
};

const OFFER_STATUS_LABELS = {
  ACTIVE: 'Disponível',
  CANCELLED: 'Encerrada',
};

const SCOPE_LABELS = {
  ALL: 'Todos',
  PERSONAL: 'Pessoal',
  TEAM: 'Equipe',
};

const RESOURCE_KIND_LABELS = {
  service: 'Serviço',
  digital_product: 'Produto Digital',
  license: 'Licenciamento',
};

const RESOURCE_KIND_FILTER_OPTIONS = ['ALL', 'service', 'digital_product', 'license'];

const CATEGORY_OPTIONS = ['Infraestrutura', 'Suporte', 'Ferramenta', 'Customização', 'Outro'];

const BILLING_LABELS = {
  once: 'Pagamento único',
  monthly: 'Mensal',
};

const resourceKindOf = (item) => item?.resourceKind || 'service';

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

const formatShortDate = (timestamp) => {
  if (!timestamp) return '—';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const addMonths = (date, months) => {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
};

const isPastDue = (timestamp) => {
  if (!timestamp) return false;
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.getTime() <= Date.now();
};

export default function Marketplace() {
  const [listingTab, setListingTab] = useState('REQUEST');
  const [listings, setListings] = useState([]);
  const [myPurchases, setMyPurchases] = useState([]);
  const [scopeFilter, setScopeFilter] = useState('ALL');
  const [resourceKindFilter, setResourceKindFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [onlyMine, setOnlyMine] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [loadingListings, setLoadingListings] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [checkout, setCheckout] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    scope: 'PERSONAL',
    resourceKind: 'service',
    category: CATEGORY_OPTIONS[0],
    price: '',
    billingCadence: 'once',
  });
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);

  const { userData, loading: loadingUserData } = useUserData();
  const { pots } = useNationalPots();
  const { showAlert, showConfirm } = useAlertModal();
  const userBalance = userData?.dracmas ?? 0;
  const currentUser = auth.currentUser;
  const isConselheiro = userData?.conselheiro === true;
  const myPot = pots.find((pot) => pot.countryCode === userData?.countryCode) ?? null;

  const statusLabels = listingTab === 'REQUEST' ? REQUEST_STATUS_LABELS : OFFER_STATUS_LABELS;
  const statusOptions = ['ALL', ...Object.keys(statusLabels)];

  // Reseta filtro de status ao trocar de aba (os conjuntos de status são diferentes)
  useEffect(() => {
    setStatusFilter('ALL');
  }, [listingTab]);

  useEffect(() => {
    setLoadingListings(true);
    const listingsRef = collection(db, 'marketplaceListings');
    const q = query(listingsRef, where('listingType', '==', listingTab));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
        setListings(items);
        setLoadingListings(false);
      },
      (error) => {
        console.error('Erro ao carregar marketplace:', error);
        setLoadingListings(false);
      }
    );

    return () => unsubscribe();
  }, [listingTab]);

  useEffect(() => {
    if (!currentUser) {
      setMyPurchases([]);
      return;
    }

    const purchasesRef = collection(db, 'marketplacePurchases');
    const q = query(purchasesRef, where('buyerId', '==', currentUser.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMyPurchases(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    });

    return () => unsubscribe();
  }, [currentUser?.uid]);

  const purchaseByListingId = useMemo(() => {
    const map = {};
    myPurchases.forEach((purchase) => {
      map[purchase.listingId] = purchase;
    });
    return map;
  }, [myPurchases]);

  const activeSubscriptions = useMemo(
    () => myPurchases.filter((purchase) => purchase.billingCadence === 'monthly' && purchase.status === 'active'),
    [myPurchases]
  );

  const normalizedSearch = searchKeyword.trim().toLowerCase();

  const filteredListings = useMemo(
    () =>
      listings.filter((item) => {
        const byScope = scopeFilter === 'ALL' || item.resourceScope === scopeFilter;
        const byResourceKind = resourceKindFilter === 'ALL' || resourceKindOf(item) === resourceKindFilter;
        const byStatus = statusFilter === 'ALL' || item.status === statusFilter;
        const bySearch =
          !normalizedSearch ||
          item.resourceName?.toLowerCase().includes(normalizedSearch) ||
          item.resourceDescription?.toLowerCase().includes(normalizedSearch) ||
          item.resourceCategory?.toLowerCase().includes(normalizedSearch) ||
          item.requesterName?.toLowerCase().includes(normalizedSearch) ||
          item.offererName?.toLowerCase().includes(normalizedSearch);

        const byMine = !onlyMine || !currentUser
          ? true
          : listingTab === 'REQUEST'
            ? item.requesterId === currentUser.uid || item.sellerId === currentUser.uid
            : item.offererId === currentUser.uid || Boolean(purchaseByListingId[item.id]);

        return byScope && byResourceKind && byStatus && bySearch && byMine;
      }),
    [listings, scopeFilter, resourceKindFilter, statusFilter, normalizedSearch, onlyMine, currentUser, listingTab, purchaseByListingId]
  );

  const summary = useMemo(() => {
    if (listingTab === 'REQUEST') {
      const counts = { total: listings.length, secondary: 0, mine: 0 };
      listings.forEach((item) => {
        if (item.status === 'OPEN') counts.secondary += 1;
        if (currentUser && item.requesterId === currentUser.uid) counts.mine += 1;
      });
      return counts;
    }

    const counts = { total: 0, secondary: 0, mine: 0 };
    listings.forEach((item) => {
      if (item.status === 'ACTIVE') counts.total += 1;
      if (currentUser && item.offererId === currentUser.uid) counts.mine += 1;
    });
    counts.secondary = myPurchases.filter((p) => p.status === 'active').length;
    return counts;
  }, [listings, currentUser, listingTab, myPurchases]);

  const openCreateModal = () => {
    if (!currentUser) {
      showAlert('Você precisa estar logado para usar o marketplace.', { type: 'warning' });
      return;
    }
    setForm({ name: '', description: '', scope: 'PERSONAL', resourceKind: 'service', category: CATEGORY_OPTIONS[0], price: '', billingCadence: 'once' });
    setIsFormModalOpen(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCreateListing = async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    const price = Number(form.price);
    const resourceName = form.name.trim();
    const resourceDescription = form.description.trim();
    const resourceCategory = form.category.trim();

    if (!resourceName || !resourceDescription || !resourceCategory || !Number.isFinite(price) || price <= 0) {
      showAlert('Preencha o recurso, a descrição, a categoria e um valor válido em Dracmas.', { type: 'warning' });
      return;
    }

    setIsSubmittingForm(true);
    try {
      const base = {
        listingType: listingTab,
        resourceName,
        resourceDescription,
        resourceScope: form.scope,
        resourceKind: form.resourceKind,
        resourceCategory,
        priceInDracmas: price,
        billingCadence: form.billingCadence,
        createdAt: serverTimestamp(),
      };

      if (listingTab === 'REQUEST') {
        await addDoc(collection(db, 'marketplaceListings'), {
          ...base,
          requesterId: currentUser.uid,
          requesterName: currentUser.displayName || userData?.name || 'Membro',
          status: 'OPEN',
        });
        showAlert('Seu pedido foi criado e já está disponível para membros do clube.', { type: 'success' });
      } else {
        await addDoc(collection(db, 'marketplaceListings'), {
          ...base,
          offererId: currentUser.uid,
          offererName: currentUser.displayName || userData?.name || 'Membro',
          status: 'ACTIVE',
        });
        showAlert('Sua oferta foi publicada no marketplace.', { type: 'success' });
      }

      setIsFormModalOpen(false);
    } catch (error) {
      console.error(error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível salvar. Tente novamente.', { type: 'error' });
    } finally {
      setIsSubmittingForm(false);
    }
  };

  const handleAcceptRequest = async (listing) => {
    if (!currentUser) return showAlert('Você precisa estar logado para atender um pedido.', { type: 'warning' });
    if (currentUser.uid === listing.requesterId) return showAlert('Você não pode atender seu próprio pedido.', { type: 'warning' });

    setProcessingId(listing.id);
    try {
      await updateDoc(doc(db, 'marketplaceListings', listing.id), {
        status: 'PENDING_PAYMENT',
        sellerId: currentUser.uid,
        sellerName: currentUser.displayName || userData?.name || 'Vendedor',
        acceptedAt: serverTimestamp(),
      });
      showAlert('Pedido aceito! Aguarde o pagamento do solicitante.', { type: 'success' });
    } catch (error) {
      console.error(error);
      showAlert('Não foi possível atender este pedido.', { type: 'error' });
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
    } catch (error) {
      console.error(error);
    } finally {
      setProcessingId(null);
    }
  };

  const handleToggleOfferStatus = async (listing) => {
    if (currentUser?.uid !== listing.offererId) return;
    setProcessingId(listing.id);
    try {
      await updateDoc(doc(db, 'marketplaceListings', listing.id), {
        status: listing.status === 'ACTIVE' ? 'CANCELLED' : 'ACTIVE',
      });
    } catch (error) {
      console.error(error);
    } finally {
      setProcessingId(null);
    }
  };

  // Excluir de vez uma oferta já encerrada: o anúncio some do Marketplace. Quem já assinou ou comprou
  // mantém o próprio registro (a compra guarda o nome do serviço).
  const handleDeleteOffer = async (listing) => {
    if (!canDeleteOffer(listing, currentUser?.uid)) return;
    const confirmed = await showConfirm(
      `Excluir "${listing.resourceName}" de vez? O serviço some do Marketplace e não dá para desfazer. Quem já comprou ou assinou mantém o registro.`,
      { title: 'Excluir serviço', confirmLabel: 'Excluir', tone: 'danger' }
    );
    if (!confirmed) return;
    setProcessingId(listing.id);
    try {
      await deleteDoc(doc(db, 'marketplaceListings', listing.id));
      showAlert('Serviço excluído.', { type: 'success' });
    } catch (error) {
      console.error(error);
      showAlert('Não foi possível excluir o serviço. Tente novamente.', { type: 'error' });
    } finally {
      setProcessingId(null);
    }
  };

  // --- Checkout: pagamento da carteira pessoal (chamado pelo CheckoutModal) ---

  const payForRequestListing = async (listing) => {
    const result = await transferDracmas(listing.sellerId, listing.priceInDracmas, {
      context: 'marketplace',
      listingId: listing.id,
    });
    const cadence = listing.billingCadence || 'once';

    await updateDoc(doc(db, 'marketplaceListings', listing.id), {
      status: 'COMPLETED',
      lastPaymentAt: serverTimestamp(),
      paidUntil: cadence === 'monthly' ? Timestamp.fromDate(addMonths(new Date(), 1)) : null,
      transactionId: result.transactionId,
    });

    await createNotificationsForUsers([listing.sellerId], {
      title: 'Venda no Marketplace',
      message: `${userData?.name || 'Um membro'} pagou "${listing.resourceName}" — +${formatDracmas(listing.priceInDracmas)}`,
      type: 'success',
    });

    return {
      transactionId: result.transactionId,
      originName: userData?.name || 'Você',
      destinationName: listing.sellerName || 'Vendedor',
      reason: listing.resourceName,
      amount: listing.priceInDracmas,
    };
  };

  const purchaseOfferListing = async (listing) => {
    const existingPurchase = purchaseByListingId[listing.id];
    const result = await transferDracmas(listing.offererId, listing.priceInDracmas, {
      context: 'marketplace',
      listingId: listing.id,
    });
    const paidUntil = listing.billingCadence === 'monthly' ? Timestamp.fromDate(addMonths(new Date(), 1)) : null;

    if (existingPurchase) {
      await updateDoc(doc(db, 'marketplacePurchases', existingPurchase.id), {
        lastPaymentAt: serverTimestamp(),
        paidUntil,
        status: 'active',
        transactionId: result.transactionId,
      });
    } else {
      await addDoc(collection(db, 'marketplacePurchases'), {
        listingId: listing.id,
        listingName: listing.resourceName,
        buyerId: currentUser.uid,
        buyerName: currentUser.displayName || userData?.name || 'Membro',
        offererId: listing.offererId,
        billingCadence: listing.billingCadence,
        amount: listing.priceInDracmas,
        purchasedAt: serverTimestamp(),
        lastPaymentAt: serverTimestamp(),
        paidUntil,
        status: 'active',
        transactionId: result.transactionId,
      });
    }

    await createNotificationsForUsers([listing.offererId], {
      title: 'Venda no Marketplace',
      message: `${userData?.name || 'Um membro'} comprou "${listing.resourceName}" — +${formatDracmas(listing.priceInDracmas)}`,
      type: 'success',
    });

    return {
      transactionId: result.transactionId,
      originName: userData?.name || 'Você',
      destinationName: listing.offererName || 'Vendedor',
      reason: listing.resourceName,
      amount: listing.priceInDracmas,
    };
  };

  // --- Checkout: proposta de pagamento via Pote Nacional (exige aprovação do Representante) ---

  const payListingWithNationalPot = async (listing, sellerId, sellerName) => {
    await proposeNationalMarketplacePurchase({
      countryCode: userData.countryCode,
      proposedByUid: currentUser.uid,
      proposedByName: userData?.name || 'Conselheiro',
      listingId: listing.id,
      listingName: listing.resourceName,
      listingDescription: listing.resourceDescription,
      sellerId,
      sellerName: sellerName || 'Vendedor',
      amount: listing.priceInDracmas,
      justification: `Compra no Marketplace: ${listing.resourceName}`,
    });
  };

  const renderRequestCard = (item) => {
    const isRequester = currentUser?.uid === item.requesterId;
    const isSeller = currentUser?.uid === item.sellerId;
    const canAccept = currentUser && !isRequester && item.status === 'OPEN';
    const renewalDue = item.status === 'COMPLETED' && item.billingCadence === 'monthly' && isPastDue(item.paidUntil);
    const canPay = currentUser && isRequester && (item.status === 'PENDING_PAYMENT' || renewalDue);
    const canCancel = currentUser && isRequester && ['OPEN', 'PENDING_PAYMENT'].includes(item.status);

    return (
      <div key={item.id} className="market-card p-5 rounded-xl border border-white/10 bg-white/5 hover:border-cyan-500/50 hover:bg-white/[0.07] transition-all flex flex-col justify-between gap-5">
        <div>
          <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 text-[10px] uppercase font-black tracking-widest px-2 py-1 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                <Sparkles className="h-3 w-3" /> Pedido
              </span>
              <span className="text-[10px] font-mono uppercase px-2 py-1 rounded-md bg-white/5 text-slate-400 border border-white/10">
                {RESOURCE_KIND_LABELS[resourceKindOf(item)]}
              </span>
            </div>
            <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-md ${
              item.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
              item.status === 'PENDING_PAYMENT' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
              item.status === 'CANCELLED' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-white/5 text-slate-300 border border-white/10'
            }`}>
              {REQUEST_STATUS_LABELS[item.status] || 'Em espera'}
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
                <p className="font-semibold text-yellow-500">{item.priceInDracmas} Ð {item.billingCadence === 'monthly' && <span className="text-slate-500 font-normal">/mês</span>}</p>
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
              <Repeat className="h-4 w-4 text-cyan-400 shrink-0" />
              <div>
                <p className="text-slate-500 text-[10px]">Cobrança</p>
                <p className="font-medium">{BILLING_LABELS[item.billingCadence] || 'Pagamento único'}</p>
              </div>
            </div>
          </div>

          {item.billingCadence === 'monthly' && item.status === 'COMPLETED' && (
            <p className="mt-2 text-[10px] font-mono text-slate-500 px-1">
              {renewalDue ? 'Renovação pendente' : `Próxima cobrança: ${formatShortDate(item.paidUntil)}`}
            </p>
          )}

          <div className="mt-3 flex justify-between items-center text-[11px] text-slate-500 px-1 font-mono">
            <span>Criado: {formatDate(item.createdAt).split(',')[0]}</span>
            <span className="truncate max-w-[150px]">Vendedor: {item.sellerName || '—'}</span>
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
                className="medieval-bronze flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 transition text-white px-3 py-2 rounded-xl text-xs font-bold uppercase disabled:opacity-50"
              >
                {processingId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShoppingCart className="h-3 w-3" />}
                Atender
              </button>
            )}
            {canPay && (
              <button
                onClick={() => setCheckout({ mode: 'pay_request', listing: item })}
                className="medieval-bronze flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 transition text-white px-3 py-2 rounded-xl text-xs font-bold uppercase"
              >
                <Coins className="h-3 w-3" />
                {renewalDue ? 'Renovar' : 'Pagar'}
              </button>
            )}
            {canCancel && (
              <button
                onClick={() => handleCancelRequest(item)}
                disabled={processingId === item.id}
                className="medieval-wine flex items-center gap-1 bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/20 transition px-3 py-2 rounded-xl text-xs font-bold uppercase disabled:opacity-50"
              >
                <X className="h-3 w-3" /> Cancelar
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderOfferCard = (item) => {
    const isOfferer = currentUser?.uid === item.offererId;
    const purchase = purchaseByListingId[item.id];
    const isMonthly = item.billingCadence === 'monthly';
    const renewalDue = purchase && isMonthly && isPastDue(purchase.paidUntil);
    const canBuy = currentUser && !isOfferer && item.status === 'ACTIVE' && (!purchase || renewalDue);

    return (
      <div key={item.id} className="market-card p-5 rounded-xl border border-white/10 bg-white/5 hover:border-emerald-500/50 hover:bg-white/[0.07] transition-all flex flex-col justify-between gap-5">
        <div>
          <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 text-[10px] uppercase font-black tracking-widest px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Store className="h-3 w-3" /> Oferta
              </span>
              <span className="text-[10px] font-mono uppercase px-2 py-1 rounded-md bg-white/5 text-slate-400 border border-white/10">
                {RESOURCE_KIND_LABELS[resourceKindOf(item)]}
              </span>
            </div>
            <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-md ${
              item.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
            }`}>
              {OFFER_STATUS_LABELS[item.status] || item.status}
            </span>
          </div>

          <h3 className="text-lg font-bold text-white mb-1 line-clamp-1">{item.resourceName}</h3>
          <p className="text-slate-400 text-xs mb-4 line-clamp-2 h-9">{item.resourceDescription}</p>

          <div className="grid gap-2 grid-cols-2 text-xs text-slate-300 bg-black/20 rounded-xl p-3 border border-white/5">
            <div className="flex items-center gap-2">
              <Handshake className="h-4 w-4 text-emerald-400 shrink-0" />
              <div>
                <p className="text-slate-500 text-[10px]">Oferecido por</p>
                <p className="font-medium truncate max-w-[100px]">{item.offererName || 'Membro'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-yellow-500 shrink-0" />
              <div>
                <p className="text-slate-500 text-[10px]">Preço</p>
                <p className="font-semibold text-yellow-500">{item.priceInDracmas} Ð {isMonthly && <span className="text-slate-500 font-normal">/mês</span>}</p>
              </div>
            </div>
          </div>

          <div className="grid gap-2 grid-cols-2 mt-2 text-xs text-slate-300 bg-black/20 rounded-xl p-3 border border-white/5">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-emerald-400 shrink-0" />
              <div>
                <p className="text-slate-500 text-[10px]">Escopo</p>
                <p className="font-medium">{item.resourceScope === 'TEAM' ? 'Equipe' : 'Pessoal'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Repeat className="h-4 w-4 text-emerald-400 shrink-0" />
              <div>
                <p className="text-slate-500 text-[10px]">Cobrança</p>
                <p className="font-medium">{BILLING_LABELS[item.billingCadence] || 'Pagamento único'}</p>
              </div>
            </div>
          </div>

          <div className="mt-3 flex justify-between items-center text-[11px] text-slate-500 px-1 font-mono">
            <span>Categoria: {item.resourceCategory || 'Geral'}</span>
            <span>Criado: {formatDate(item.createdAt).split(',')[0]}</span>
          </div>
        </div>

        <div className="border-t border-white/10 pt-4 flex items-center justify-between gap-2">
          <div className="text-[11px] text-slate-500 italic">
            {isOfferer ? 'Sua oferta.' : purchase ? (isMonthly ? (renewalDue ? 'Assinatura vencida.' : `Próxima cobrança: ${formatShortDate(purchase.paidUntil)}`) : 'Você já adquiriu.') : 'Disponível.'}
          </div>

          <div className="flex gap-2">
            {isOfferer && (
              <button
                onClick={() => handleToggleOfferStatus(item)}
                disabled={processingId === item.id}
                className={`${item.status === 'ACTIVE' ? 'medieval-wine' : 'medieval-bronze'} flex items-center gap-1.5 transition px-3 py-2 rounded-xl text-xs font-bold uppercase disabled:opacity-50 ${
                  item.status === 'ACTIVE'
                    ? 'bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/20'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                {processingId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                {item.status === 'ACTIVE' ? 'Encerrar' : 'Reativar'}
              </button>
            )}
            {canDeleteOffer(item, currentUser?.uid) && (
              <button
                onClick={() => handleDeleteOffer(item)}
                disabled={processingId === item.id}
                className="medieval-wine flex items-center gap-1.5 transition px-3 py-2 rounded-xl text-xs font-bold uppercase disabled:opacity-50 bg-red-600 hover:bg-red-500 text-white"
              >
                <Trash2 className="h-3 w-3" /> Excluir
              </button>
            )}
            {canBuy && (
              <button
                onClick={() => setCheckout({ mode: 'buy_offer', listing: item })}
                className="medieval-bronze flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 transition text-white px-3 py-2 rounded-xl text-xs font-bold uppercase"
              >
                <ShoppingCart className="h-3 w-3" />
                {renewalDue ? 'Renovar' : isMonthly ? 'Assinar' : 'Comprar'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20"></div>
      <SnowEffect />

      <Navbars />

      <main className="container mx-auto px-4 py-12 flex flex-col items-center">
        <div className="w-full max-w-6xl space-y-8">

          {/* Header */}
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-black tracking-tighter uppercase text-white">Mercado</h1>
              <p className="text-slate-400 text-sm mt-1">Peça recursos à comunidade ou ofereça o que você tem para dar em troca de Dracmas.</p>
            </div>

            <div className="flex items-center gap-4 flex-wrap">
              <button
                onClick={openCreateModal}
                className={`medieval-bronze font-black text-xs uppercase tracking-wider py-4 px-6 rounded-2xl flex items-center gap-2 transition-all transform hover:-translate-y-0.5 text-slate-950 ${
                  listingTab === 'REQUEST'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 shadow-[0_0_25px_rgba(168,85,247,0.4)]'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 shadow-[0_0_25px_rgba(16,185,129,0.4)]'
                }`}
              >
                <PlusCircle className="h-4 w-4" strokeWidth={3} />
                {listingTab === 'REQUEST' ? 'Pedir Recurso' : 'Oferecer Recurso'}
              </button>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col items-center min-w-[100px]">
                <span className="text-[10px] font-black uppercase text-slate-500">Saldo</span>
                <span className="text-sm font-black text-yellow-500 uppercase flex items-center gap-1">
                  <Coins className="h-4 w-4" />
                  {loadingUserData ? '...' : formatDracmas(userBalance)}
                </span>
              </div>
            </div>
          </header>

          {/* Abas: Pedidos / Ofertas */}
          <div className="flex bg-black/20 p-1 rounded-lg border border-white/10 w-fit">
            <button
              onClick={() => setListingTab('REQUEST')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold uppercase transition ${
                listingTab === 'REQUEST' ? 'bg-white/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> Pedidos
            </button>
            <button
              onClick={() => setListingTab('OFFER')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold uppercase transition ${
                listingTab === 'OFFER' ? 'bg-white/10 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Store className="h-3.5 w-3.5" /> Ofertas
            </button>
          </div>

          {/* Cards de Resumo */}
          <section className="member-stats-row market-stats-row grid gap-4 grid-cols-1 sm:grid-cols-3">
            <article className="member-stat member-stat--verde rounded-xl bg-slate-900/50 border border-white/5 p-5">
              <p className="member-stat-label text-xs uppercase tracking-widest text-slate-500 font-mono">
                {listingTab === 'REQUEST' ? 'Pedidos ativos' : 'Ofertas disponíveis'}
              </p>
              <p className="member-stat-value mt-2 text-3xl font-black text-slate-100">
                {listingTab === 'REQUEST' ? listings.filter((i) => i.status !== 'CANCELLED').length : summary.total}
              </p>
            </article>
            <article className="member-stat member-stat--vermelha rounded-xl bg-slate-900/50 border border-white/5 p-5">
              <p className="member-stat-label text-xs uppercase tracking-widest text-slate-500 font-mono">
                {listingTab === 'REQUEST' ? 'Pedidos aguardando' : 'Minhas assinaturas/compras'}
              </p>
              <p className="member-stat-value mt-2 text-3xl font-black text-slate-100">{summary.secondary}</p>
            </article>
            <article className="member-stat member-stat--azul rounded-xl bg-slate-900/50 border border-white/5 p-5">
              <p className="member-stat-label text-xs uppercase tracking-widest text-slate-500 font-mono">
                {listingTab === 'REQUEST' ? 'Meus pedidos' : 'Minhas ofertas'}
              </p>
              <p className="member-stat-value mt-2 text-3xl font-black text-slate-100">{summary.mine}</p>
            </article>
          </section>

          {/* Minhas Assinaturas */}
          {activeSubscriptions.length > 0 && (
            <section className="mission-bar rounded-xl bg-slate-900/50 border border-white/5 p-5">
              <p className="text-xs uppercase tracking-widest text-slate-500 font-mono mb-3 flex items-center gap-2">
                <Repeat className="h-3.5 w-3.5" /> Minhas Assinaturas
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {activeSubscriptions.map((purchase) => (
                  <div key={purchase.id} className="flex items-center justify-between gap-3 bg-black/20 border border-white/5 rounded-lg p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{purchase.listingName || 'Assinatura'}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{formatDracmas(purchase.amount ?? 0)}/mês</p>
                    </div>
                    <span className="text-[10px] font-mono text-cyan-400 shrink-0 text-right">
                      Próxima cobrança
                      <br />
                      {formatShortDate(purchase.paidUntil)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Filtros e Busca */}
          <section className="mission-bar flex flex-col lg:flex-row gap-4 bg-white/5 border border-white/10 p-4 rounded-xl items-stretch lg:items-center justify-between">
            <div className="flex flex-wrap items-center gap-3">
              {/* Escopo */}
              <div className="flex flex-wrap max-w-full bg-black/20 p-1 rounded-lg border border-white/10">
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

              {/* Tipo de recurso */}
              <div className="flex flex-wrap max-w-full bg-black/20 p-1 rounded-lg border border-white/10">
                {RESOURCE_KIND_FILTER_OPTIONS.map((kind) => (
                  <button
                    key={kind}
                    onClick={() => setResourceKindFilter(kind)}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold uppercase transition whitespace-nowrap ${
                      resourceKindFilter === kind ? 'bg-white/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {kind === 'ALL' ? 'Todos os tipos' : RESOURCE_KIND_LABELS[kind]}
                  </button>
                ))}
              </div>

              {/* Status */}
              <div className="flex flex-wrap bg-black/20 p-1 rounded-lg border border-white/10">
                {statusOptions.map((status) => (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold uppercase transition whitespace-nowrap ${
                      statusFilter === status ? 'bg-white/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {status === 'ALL' ? 'Todos' : statusLabels[status]}
                  </button>
                ))}
              </div>

              {/* Meus */}
              <button
                onClick={() => setOnlyMine((prev) => !prev)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition border shrink-0 ${
                  onlyMine ? 'bg-white/10 text-cyan-400 border-cyan-500/30' : 'bg-black/20 text-slate-400 border-white/10 hover:text-slate-200'
                }`}
              >
                Meus recursos
              </button>
            </div>

            {/* Busca */}
            <div className="relative w-full lg:max-w-xs">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 h-4 w-4" />
              <input
                type="search"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Buscar recurso, categoria ou membro..."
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
              <p className="text-sm font-bold uppercase tracking-wider text-slate-300">
                {listingTab === 'REQUEST' ? 'Nenhum pedido encontrado.' : 'Nenhuma oferta encontrada.'}
              </p>
              <p className="mt-1 text-xs text-slate-500">Experimente alterar os filtros aplicados.</p>
            </div>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredListings.map((item) => (listingTab === 'REQUEST' ? renderRequestCard(item) : renderOfferCard(item)))}
            </section>
          )}

          {/* Modal de Criação */}
          {isFormModalOpen && (
            <CreateListingModal
              listingTab={listingTab}
              form={form}
              categoryOptions={CATEGORY_OPTIONS}
              billingLabels={BILLING_LABELS}
              isSubmitting={isSubmittingForm}
              onInputChange={handleInputChange}
              onFieldChange={handleFieldChange}
              onSubmit={handleCreateListing}
              onClose={() => setIsFormModalOpen(false)}
            />
          )}

          {/* Checkout */}
          {checkout && (
            <CheckoutModal
              itemName={checkout.listing.resourceName}
              amount={checkout.listing.priceInDracmas}
              billingCadence={checkout.listing.billingCadence || 'once'}
              destinationName={
                checkout.mode === 'pay_request'
                  ? checkout.listing.sellerName || 'Vendedor'
                  : checkout.listing.offererName || 'Vendedor'
              }
              buyerBalance={userBalance}
              isConselheiro={isConselheiro}
              pot={myPot}
              onClose={() => setCheckout(null)}
              payNow={() =>
                checkout.mode === 'pay_request'
                  ? payForRequestListing(checkout.listing)
                  : purchaseOfferListing(checkout.listing)
              }
              payWithNationalPot={() =>
                payListingWithNationalPot(
                  checkout.listing,
                  checkout.mode === 'pay_request' ? checkout.listing.sellerId : checkout.listing.offererId,
                  checkout.mode === 'pay_request' ? checkout.listing.sellerName : checkout.listing.offererName
                )
              }
            />
          )}

        </div>
      </main>
    </div>
  );
}
