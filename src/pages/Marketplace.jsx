import React, { useState, useEffect } from 'react';
import { db, auth } from '../services/firebase'; // Ajuste conforme necessário
import { collection, query, where, onSnapshot, doc, runTransaction, addDoc } from 'firebase/firestore'; // Importe addDoc
import { Shield, User, Users, Coins, Tag, ShoppingCart, PlusCircle, X, Loader2 } from 'lucide-react'; // Ícones extra

export default function Marketplace() {
  const [listings, setListings] = useState([]);
  const [userBalance, setUserBalance] = useState(2500); // Exemplo, pegue do BD se possível
  const [scopeFilter, setScopeFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL'); 
  const [loadingListings, setLoadingListings] = useState(true);

  // Estado para controlar a abertura do modal
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  // Estado para os campos do formulário no modal
  const [sellingResource, setSellingResource] = useState({
    name: '',
    description: '',
    scope: 'PERSONAL', // Padrão
    price: '',
  });
  const [isSubmittingResource, setIsSubmittingResource] = useState(false); // Carregamento no modal

  useEffect(() => {
    const listingsRef = collection(db, 'marketplaceListings');
    const q = query(listingsRef, where('status', '==', 'ACTIVE'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() });
      });
      setListings(items);
      setLoadingListings(false);
    }, (error) => {
        console.error("Erro ao carregar anúncios:", error);
        setLoadingListings(false);
        // Exiba um alerta ou erro para o usuário se necessário
    });

    return () => unsubscribe();
  }, []);

  // Filtragem
  const filteredListings = listings.filter((item) => {
    const matchesScope = scopeFilter === 'ALL' || item.resourceScope === scopeFilter;
    const matchesType = typeFilter === 'ALL' || 
      (typeFilter === 'OFFICIAL' && !item.sellerId) || 
      (typeFilter === 'CUSTOM' && item.sellerId);
    return matchesScope && matchesType;
  });

  // --- Função para lidar com a Venda ---
  const handleOpenSellModal = () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
        alert('Você precisa estar logado para vender um recurso!');
        return;
    }
    setSellingResource({ // Limpa o formulário ao abrir
        name: '',
        description: '',
        scope: 'PERSONAL',
        price: '',
    });
    setIsSellModalOpen(true);
  };

  const handleCreateListing = async (e) => {
    e.preventDefault(); // Impede o recarregamento da página

    const currentUser = auth.currentUser;
    if (!currentUser) return alert('Você precisa estar logado!');

    // Validação básica
    const price = parseInt(sellingResource.price, 10);
    if (!sellingResource.name || !sellingResource.description || isNaN(price) || price <= 0) {
      alert('Por favor, preencha todos os campos corretamente. O preço deve ser maior que zero.');
      return;
    }

    setIsSubmittingResource(true);

    try {
      const listingsRef = collection(db, 'marketplaceListings');
      await addDoc(listingsRef, {
        resourceName: sellingResource.name,
        resourceDescription: sellingResource.description,
        resourceScope: sellingResource.scope,
        priceInDracmas: price,
        sellerId: currentUser.uid,
        sellerName: currentUser.displayName || 'Membro', // Nome de exibição, pegue do seu perfil se necessário
        status: 'ACTIVE',
        createdAt: new Date(),
      });

      alert('Anúncio criado com sucesso!');
      setIsSellModalOpen(false); // Fecha o modal após o sucesso
    } catch (error) {
      console.error('Erro ao criar anúncio:', error);
      alert('Ocorreu um erro ao criar o anúncio.');
    } finally {
      setIsSubmittingResource(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSellingResource({ ...sellingResource, [name]: value });
  };

  // --- Função de Compra (Inalterada) ---
  const handleBuyResource = async (listing) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return alert('Você precisa estar logado!');
    if (userBalance < listing.priceInDracmas) return alert('Dracmas insuficientes!');

    const buyerRef = doc(db, 'users', currentUser.uid);
    const listingRef = doc(db, 'marketplaceListings', listing.id);
    const transactionRef = doc(collection(db, 'transactions')); // Novo documento na coleção 'transactions'

    try {
      await runTransaction(db, async (transaction) => {
        // ... (Sua lógica de transação existente permanece aqui)
        if (listing.sellerId) {
          const sellerRef = doc(db, 'users', listing.sellerId);
          //transaction.update(sellerRef, { balance: increment(listing.priceInDracmas) }); // Exemplo
        }
        transaction.update(listingRef, { status: 'SOLD' });
        transaction.set(transactionRef, {
          buyerId: currentUser.uid,
          sellerId: listing.sellerId || 'OFFICIAL',
          listingId: listing.id,
          amountPaid: listing.priceInDracmas,
          createdAt: new Date()
        });
      });

      alert('Compra realizada com sucesso!');
    } catch (error) {
      console.error('Transaction failed: ', error);
      alert('Erro ao processar a compra.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-6">
      {/* Header do Mercado */}
      <header className="flex flex-col md:flex-row justify-between items-center bg-slate-800 p-6 rounded-2xl border border-slate-700 mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-wide text-indigo-400">Mercado de Dracmas</h1>
          <p className="text-slate-400 text-sm mt-1">Adquira recursos oficiais ou negocie com outros membros.</p>
        </div>
        
        <div className="flex items-center gap-6">
          {/* Contador de Dracmas */}
          <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 px-4 py-2 rounded-xl">
            <Coins className="text-amber-400 h-6 w-6 animate-pulse" />
            <span className="text-xl font-bold text-amber-400">{userBalance} <span className="text-xs">Dracmas</span></span>
          </div>
          
          {/* Botão Vender Recurso (Agora abre o modal) */}
          <button 
            onClick={handleOpenSellModal} // Chama a função que abre o modal
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 transition px-4 py-2 rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/20"
          >
            <PlusCircle className="h-4 w-4" /> Vender Recurso
          </button>
        </div>
      </header>

      {/* Seção de Filtros (Inalterada) */}
      <section className="flex flex-wrap items-center justify-between gap-4 mb-6 bg-slate-800/50 p-4 rounded-xl border border-slate-700/60">
        <div className="flex items-center gap-4 flex-wrap">
          {/* Filtro de Escopo */}
          <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-700">
            {['ALL', 'PERSONAL', 'TEAM'].map((scope) => (
              <button
                key={scope}
                onClick={() => setScopeFilter(scope)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                  scopeFilter === scope ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {scope === 'ALL' ? 'Todos' : scope === 'PERSONAL' ? 'Pessoal' : 'Equipe'}
              </button>
            ))}
          </div>

          {/* Filtro de Origem */}
          <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-700">
            {['ALL', 'OFFICIAL', 'CUSTOM'].map((type) => (
              <button
                key={type}
                onClick={() => setTypeFilter(type)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                  typeFilter === type ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {type === 'ALL' ? 'Qualquer Origem' : type === 'OFFICIAL' ? 'Oficiais' : 'Membros (P2P)'}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-400 font-mono">{filteredListings.length} recursos disponíveis</p>
      </section>

      {/* Grid de Itens (Inalterada) */}
      {loadingListings ? (
        <div className="text-center py-20 text-slate-400">Carregando mercado...</div>
      ) : (
        <main className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredListings.map((item) => (
            <div 
              key={item.id} 
              className="bg-slate-800 border border-slate-700 hover:border-indigo-500/50 transition-all duration-300 rounded-2xl p-5 flex flex-col justify-between group"
            >
              <div>
                {/* Badges de Categoria */}
                <div className="flex justify-between items-center mb-4">
                  <span className={`flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded-md ${
                    item.resourceScope === 'TEAM' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                  }`}>
                    {item.resourceScope === 'TEAM' ? <Users className="h-3 w-3" /> : <User className="h-3 w-3" />}
                    {item.resourceScope === 'TEAM' ? 'Equipe' : 'Pessoal'}
                  </span>

                  <span className={`text-[10px] font-medium px-2 py-1 rounded-md ${
                    !item.sellerId ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20' : 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
                  }`}>
                    {!item.sellerId ? 'Oficial' : `User: @${item.sellerName || 'Membro'}`}
                  </span>
                </div>

                {/* Info do Item */}
                <h3 className="text-lg font-bold text-slate-100 group-hover:text-indigo-400 transition mb-1">{item.resourceName}</h3>
                <p className="text-slate-400 text-sm line-clamp-2 mb-4">{item.resourceDescription}</p>
              </div>

              {/* Footer do Card (Preço e Ação) */}
              <div className="border-t border-slate-700/60 pt-4 mt-2 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <Coins className="text-amber-500 h-4 w-4" />
                  <span className="font-extrabold text-amber-400 text-lg">{item.priceInDracmas}</span>
                </div>

                <button 
                  onClick={() => handleBuyResource(item)}
                  className="flex items-center gap-1.5 bg-slate-700 hover:bg-indigo-600 transition text-slate-200 hover:text-white px-3 py-2 rounded-xl text-xs font-semibold"
                >
                  <ShoppingCart className="h-3.5 w-3.5" /> Comprar
                </button>
              </div>
            </div>
          ))}
        </main>
      )}

      {/* --- MODAL PARA VENDER RECURSO --- */}
      {isSellModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-800 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden relative p-8">
            <button 
              onClick={() => setIsSellModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-full bg-slate-700 hover:bg-slate-600 transition"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-6 flex gap-3 items-center">
              <div className="bg-indigo-500/10 p-3 rounded-2xl border border-indigo-500/20">
                <Tag className="h-7 w-7 text-indigo-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-indigo-400">Vender Novo Recurso</h2>
                <p className="text-slate-400 text-sm mt-0.5">Defina os detalhes e o preço em Dracmas.</p>
              </div>
            </div>

            <form onSubmit={handleCreateListing} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-1.5">Nome do Recurso</label>
                <input 
                  type="text"
                  name="name"
                  value={sellingResource.name}
                  onChange={handleInputChange}
                  placeholder="Ex: Template de Relatório de KPIs"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-700 border border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-1.5">Descrição Curta</label>
                <textarea 
                  name="description"
                  value={sellingResource.description}
                  onChange={handleInputChange}
                  placeholder="Descreva o que seu recurso faz em poucas palavras."
                  required
                  rows="3"
                  className="w-full px-4 py-3 rounded-xl bg-slate-700 border border-slate-600 text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 resize-none"
                />
              </div>

              <div className="flex gap-6">
                <div className="w-1/2">
                    <label className="block text-sm font-semibold text-slate-300 mb-1.5">Escopo</label>
                    <div className="flex bg-slate-700 p-1 rounded-xl border border-slate-600">
                        {['PERSONAL', 'TEAM'].map((scopeOption) => (
                            <button
                                type="button"
                                key={scopeOption}
                                onClick={() => setSellingResource({ ...sellingResource, scope: scopeOption })}
                                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                                    sellingResource.scope === scopeOption ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                {scopeOption === 'TEAM' ? <Users className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
                                {scopeOption === 'PERSONAL' ? 'Pessoal' : 'Equipe'}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="w-1/2">
                  <label className="block text-sm font-semibold text-slate-300 mb-1.5">Preço (Dracmas)</label>
                  <div className="relative">
                    <Coins className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-500 h-5 w-5" />
                    <input 
                      type="number"
                      name="price"
                      value={sellingResource.price}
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
                  onClick={() => setIsSellModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-slate-300 hover:text-white bg-slate-700 hover:bg-slate-600 font-semibold transition"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isSubmittingResource}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmittingResource ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /> Anunciando...</>
                  ) : (
                      <>Criar Anúncio</>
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