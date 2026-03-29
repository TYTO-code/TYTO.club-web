import React from 'react';

const BottomNav = () => {
  const menuItems = [
    { label: 'Projetos', color: 'border-emerald-500 text-emerald-400' },
    { label: 'Github', color: 'border-slate-500 text-slate-300' },
    { label: 'ClickUp', color: 'border-pink-500 text-pink-400' },
    { label: 'Sala de Treinamento', color: 'border-blue-500 text-blue-400' },
  ];

  return (
    <footer className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-5xl">
      <div className="flex justify-between gap-4">
        {menuItems.map((item) => (
          <button
            key={item.label}
            className={`flex-1 py-2 px-4 rounded-md border bg-slate-900/40 backdrop-blur-sm 
              hover:scale-105 transition-all duration-200 font-semibold tracking-tighter uppercase text-sm
              ${item.color}`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </footer>
  );
};

export default BottomNav;
