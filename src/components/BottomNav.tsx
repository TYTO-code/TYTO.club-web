import React from 'react';
import { Link } from 'react-router-dom';

const BottomNav = () => {
  const menuItems = [
    { label: 'Projetos', color: 'border-emerald-500 text-emerald-400', link: '/projects', external: false },
    { label: 'Github', color: 'border-slate-500 text-slate-300', link: 'https://github.com', external: true },
    { label: 'ClickUp', color: 'border-pink-500 text-pink-400', link: 'https://clickup.com', external: true },
    { label: 'Missões', color: 'border-blue-500 text-blue-400', link: '/missions', external: false },
  ];

  return (
    <footer className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-5xl z-50">
      <div className="flex justify-between gap-4">
        {menuItems.map((item) => {
          const baseStyles = `flex-1 py-2 px-4 rounded-md border bg-slate-900/40 backdrop-blur-sm 
            hover:scale-105 transition-all duration-200 font-semibold tracking-tighter 
            uppercase text-[10px] sm:text-sm text-center shadow-lg ${item.color}`;

          if (item.external) {
            return (
              <a 
                key={item.label} 
                href={item.link} 
                target="_blank" 
                rel="noopener noreferrer"
                className={baseStyles}
              >
                {item.label}
              </a>
            );
          }

          return (
            <Link 
              key={item.label} 
              to={item.link} 
              className={baseStyles}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </footer>
  );
};

export default BottomNav;
