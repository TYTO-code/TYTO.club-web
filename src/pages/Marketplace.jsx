import React, { useState, useEffect } from 'react';
import { db, auth } from '../services/firebase'; // Ajuste o caminho conforme seu projeto
import { collection, query, where, onSnapshot, doc, runTransaction } from 'firebase/firestore';
import { Shield, User, Users, Coins, Tag, ShoppingCart, PlusCircle } from 'lucide-react';

export default function Marketplace() {
  const [listings, setListings] = useState([]);
  const [userBalance, setUserBalance] = useState(2500); // Exemplo de saldo inicial em Dracmas
  const [scopeFilter, setScopeFilter] = useState('ALL'); // ALL, PERSONAL, TEAM
  const [typeFilter, setTypeFilter] = useState('ALL');   // ALL, OFFICIAL, CUSTOM
  const [loading, setLoading] = useState(true);

  // Buscar anúncios do Firestore em tempo real
  useEffect(() => {
    const listingsRef = collection(db, 'marketplaceListings');
    
    // Filtros dinâmicos baseados no estado da página
    let constraints = [where('status', '==', 'ACTIVE')];
    
    const q = query(listingsRef, ...constraints);

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() });
      });
      setListings(items);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Filtragem no Client-Side para os botões da UI
  const filteredListings = listings.filter((item) => {
    const matchesScope = scopeFilter === 'ALL' || item.resourceScope === scopeFilter;
    const matchesType = typeFilter === 'ALL' || 
      (typeFilter === 'OFFICIAL' && !item.sellerId) || 
      (typeFilter === 'CUSTOM' && item.sellerId);
    return matchesScope && matchesType;
  });

  // Função de compra usando Firestore Transaction (Segurança Atômica)
  const handleBuyResource = async (listing) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return alert('Você precisa estar logado!');
    if (userBalance < listing.priceInDracmas) return alert('Dracmas insuficientes!');

    const buyerRef = doc(db, 'users', currentUser.uid);
    const listingRef = doc(db, 'marketplaceListings', listing.id);
    const transactionRef = doc(collection(db, 'transactions'));

    try {
      await runTransaction(db, async (transaction) => {
        // 1. Deduzir saldo do comprador (Simulação local aqui, mas no Firestore seria no doc do user)
        // 2. Se P2P, adicionar saldo ao vendedor
        if (listing.sellerId) {
          const sellerRef = doc(db, 'users', listing.sellerId);
          transaction.update(sellerRef, { balance: increment(listing.priceInDracmas) });
        }
        
        // 3. Atualizar status do anúncio
        transaction.update(listingRef, { status: 'SOLD' });
        
        // 4. Criar o histórico de transação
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
          
          <button className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 transition px-4 py-2 rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/20">
            <PlusCircle className="h-4 w-4" /> Vender Recurso
          </button>
        </div>
      </header>

      {/* Seção de Filtros */}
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

      {/* Grid de Itens */}
      {loading ? (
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
    </div>
  );
}
