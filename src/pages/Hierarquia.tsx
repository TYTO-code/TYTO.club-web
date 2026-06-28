import { HIERARCHY_TIERS, USER_TIERS } from '../constants/clanData';

// Dentro do escopo do map principal na sua section:
{HIERARCHY_TIERS.map((tier, index) => (
  <Card key={tier.title} className={`overflow-hidden border transition-all ${tier.borderColor} bg-slate-900/60 backdrop-blur-md shadow-2xl`}>
    <CardHeader className="border-b border-white/10 pb-4 bg-white/[0.02]">
      <CardTitle className={`flex items-center justify-between text-xl ${tier.color}`}>
        <span className="font-bold tracking-wide">{tier.title}</span>
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 bg-white/5 px-2 py-1 rounded">
          Tier {HIERARCHY_TIERS.length - index}
        </span>
      </CardTitle>
      <p className="text-sm text-slate-300 font-medium">{tier.description}</p>
    </CardHeader>
    <CardContent className="p-0">
      <div className="divide-y divide-white/5">
        {tier.ranks.map((rankName) => {
          const rank = USER_TIERS[rankName]; // Puxa os dados completos da fonte centralizada
          if (!rank) return null;
          
          return (
            <button
              key={rank.name}
              onClick={() => setSelectedRank(rank)}
              className="w-full flex items-center justify-between gap-4 p-5 transition-all hover:bg-white/[0.07] text-left group"
            >
              <div className="flex items-center gap-5">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-[#020617]/80 ring-1 ring-white/20 ${rank.color} group-hover:scale-110 transition-transform shadow-inner`}>
                  <rank.icon className="h-6 w-6" />
                </div>
                <div>
                  <h4 className={`text-lg font-bold tracking-wide ${rank.color}`}>{rank.name}</h4>
                  <p className="text-xs text-slate-400 line-clamp-1">{rank.desc}</p>
                </div>
              </div>
              <div className="text-right flex items-center gap-4">
                <div>
                  <span className="block text-[10px] font-black uppercase text-slate-500">Requer</span>
                  <div className="flex items-center gap-1.5">
                    <Zap className="h-4 w-4 text-yellow-400 fill-yellow-400/20" />
                    <span className="font-mono font-bold text-white text-base tracking-tighter">{rank.xp}</span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </CardContent>
  </Card>
))}
