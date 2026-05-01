import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X } from 'lucide-react';

const SearchBar = ({ data, searchKeys, placeholder, onSelect }) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  // In-memory filtering
  const results = query
    ? data.filter(item => 
        searchKeys.some(key => 
          String(item[key]).toLowerCase().includes(query.toLowerCase())
        )
      )
    : [];

  return (
    <div className="relative w-full max-w-md mx-auto z-50">
      <div className={`relative flex items-center bg-dark-surface border transition-colors rounded-xl overflow-hidden ${isFocused ? 'border-primary' : 'border-dark-border'}`}>
        <div className="pl-4 text-dark-muted">
          <Search size={18} />
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setTimeout(() => setIsFocused(false), 200)}
          placeholder={placeholder || 'Search...'}
          className="w-full bg-transparent border-none outline-none px-3 py-3 text-sm text-white placeholder-dark-muted"
        />
        {query && (
          <button onClick={() => setQuery('')} className="pr-4 text-dark-muted hover:text-white">
            <X size={16} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {isFocused && query && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full left-0 w-full mt-2 bg-dark-surface border border-dark-border rounded-xl shadow-xl overflow-hidden"
          >
            {results.length > 0 ? (
              <ul className="max-h-60 overflow-y-auto">
                {results.map((item, i) => (
                  <li 
                    key={item.id || item._id || i}
                    onMouseDown={() => {
                      if(onSelect) onSelect(item);
                      setQuery('');
                    }}
                    className="px-4 py-3 border-b border-dark-border/50 hover:bg-white/5 cursor-pointer text-sm"
                  >
                    <div className="text-white font-medium">{item[searchKeys[0]]}</div>
                    {searchKeys[1] && <div className="text-dark-muted text-xs">{item[searchKeys[1]]}</div>}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4 text-center text-sm text-dark-muted">
                No results found for "{query}"
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SearchBar;
