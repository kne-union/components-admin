import { useSearchParams } from 'react-router-dom';
import Language from './Language';

const AccountLanguage = props => {
  const [searchParams, setSearchParams] = useSearchParams();
  return (
    <Language
      {...props}
      onLocaleChange={nextLocale => {
        const next = new URLSearchParams(searchParams);
        next.set('language', nextLocale);
        setSearchParams(next, { replace: true });
      }}
    />
  );
};

export default AccountLanguage;
