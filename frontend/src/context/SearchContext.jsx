import { createContext, useCallback, useContext, useState } from 'react';

const SearchContext = createContext({
  searchQuery: '',
  setSearchQuery: () => {},
  scrollTrigger: 0,
  triggerScrollToResults: () => {},
});

export function SearchProvider({ children }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [scrollTrigger, setScrollTrigger] = useState(0);

  const triggerScrollToResults = useCallback(() => {
    setScrollTrigger((n) => n + 1);
  }, []);

  return (
    <SearchContext.Provider
      value={{
        searchQuery,
        setSearchQuery,
        scrollTrigger,
        triggerScrollToResults,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
}

export const useEventSearch = () => useContext(SearchContext);
