import React from 'react';
import { quickLinks } from '../data/mockData';
import * as Icons from 'lucide-react';
import { Link } from 'react-router-dom';

const QuickLinks = () => {
  return (
    <div className="flex justify-between items-center w-full px-4 py-4">
      {quickLinks.map((link) => {
        const IconComponent = Icons[link.icon] || Icons.Circle;
        return (
          <Link key={link.id} to={link.to} className="flex flex-col items-center gap-3 cursor-pointer group">
            <div className="w-16 h-16 rounded-full bg-white shadow-sm flex items-center justify-center border border-gray-100 group-hover:shadow-md group-hover:-translate-y-1 transition-all duration-300">
              <IconComponent className="text-gray-600 w-6 h-6 group-hover:text-blue-600 transition-colors" />
            </div>
            <span className="text-sm font-medium text-gray-700 text-center w-24 leading-tight group-hover:text-black transition-colors">{link.title}</span>
          </Link>
        );
      })}
    </div>
  );
};

export default QuickLinks;
