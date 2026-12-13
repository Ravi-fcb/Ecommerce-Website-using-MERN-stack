import { Outlet } from 'react-router-dom';
import CustomerNavbar from '../components/layout/CustomerNavbar';
import CustomerFooter from '../components/layout/CustomerFooter';

const CustomerLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <CustomerNavbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <CustomerFooter />
    </div>
  );
};

export default CustomerLayout;
