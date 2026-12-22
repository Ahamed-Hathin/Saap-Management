import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from './context/AuthContext';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import ManageEmployees from './pages/ManageEmployees';
import ManageOrders from './pages/ManageOrders';
import OrderDetails from './pages/OrderDetails';
import Settings from './pages/Settings';
import Tasks from './pages/Tasks';
import ManageClients from './pages/ManageClients';
import ClientDetails from './pages/ClientDetails';
import ClientOrders from './pages/ClientOrders';
import ManageExpenses from './pages/ManageExpenses';
import ExpenseHistory from './pages/ExpenseHistory';
import PaymentMethodDetails from './pages/PaymentMethodDetails';
import ManageStack from './pages/ManageStack';
import Quotation from './pages/Quotation';
import GstBilling from './pages/GstBilling';
import AttendanceDashboard from './pages/AttendanceDashboard';
import MyAttendance from './pages/MyAttendance';
import MonthlyAttendance from './pages/MonthlyAttendance';
import OverallMonthlyAttendance from './pages/OverallMonthlyAttendance';
import SalaryAutomate from './pages/SalaryAutomate';
import Notifications from './pages/Notifications';

const PrivateRoute = ({ children, role, excludeUser, requiredPage }) => {
  const { user, loading, logout } = useContext(AuthContext);

  if (loading) return <div>Loading...</div>;

  if (!user) return <Navigate to="/login" />;

  if (role && user.role !== role) {
    return (
      <div className="p-5 text-center">
        <h4>Unauthorized Access</h4>
        <p>You don't have permission to view this page.</p>
        <button className="btn btn-primary" onClick={() => { logout(); window.location.href = '/login'; }}>Logout</button>
      </div>
    );
  }
  
  if (user.role === 'Admin') return children;

  const hasPageAccess = (page) => {
    if (!user.accessiblePages) return false;
    if (user.accessiblePages.includes(page)) return true;
    if (page === 'Stock Management' && user.accessiblePages.includes('Manage Stock')) return true;
    return false;
  };

  if (requiredPage && !hasPageAccess(requiredPage)) {
    return (
      <div className="p-5 text-center">
        <h4>Unauthorized Access</h4>
        <p>You don't have permission to view this page.</p>
        <button className="btn btn-primary" onClick={() => { logout(); window.location.href = '/login'; }}>Logout</button>
      </div>
    );
  }

  if (excludeUser && user.name?.toLowerCase() === excludeUser.toLowerCase()) {
    return (
      <div className="p-5 text-center">
        <h4>Unauthorized Access</h4>
        <p>You don't have permission to view this page.</p>
        <button className="btn btn-primary" onClick={() => { logout(); window.location.href = '/login'; }}>Logout</button>
      </div>
    );
  }

  return children;
};

function App() {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return <div className="d-flex justify-content-center align-items-center vh-100">Loading...</div>;
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
        
        <Route path="/" element={
          <Navigate to={user ? (user.role === 'Admin' ? '/admin/dashboard' : '/employee/orders') : '/login'} />
        } />

        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={<PrivateRoute role="Admin"><AdminDashboard /></PrivateRoute>} />
        <Route path="/admin/employees" element={<PrivateRoute role="Admin"><ManageEmployees /></PrivateRoute>} />
        <Route path="/admin/orders" element={<PrivateRoute role="Admin"><ManageOrders /></PrivateRoute>} />
        <Route path="/admin/payment-method/:method" element={<PrivateRoute role="Admin"><PaymentMethodDetails /></PrivateRoute>} />
        <Route path="/admin/tasks" element={<PrivateRoute role="Admin"><Tasks /></PrivateRoute>} />
        <Route path="/admin/expenses" element={<PrivateRoute role="Admin"><ManageExpenses /></PrivateRoute>} />
        <Route path="/admin/expenses/history/:name" element={<PrivateRoute role="Admin"><ExpenseHistory /></PrivateRoute>} />
        <Route path="/admin/stack" element={<PrivateRoute requiredPage="Stock Management"><ManageStack /></PrivateRoute>} />
        <Route path="/stock" element={<PrivateRoute requiredPage="Stock Management"><ManageStack /></PrivateRoute>} />
        <Route path="/stack" element={<PrivateRoute requiredPage="Stock Management"><ManageStack /></PrivateRoute>} />
        <Route path="/admin/my-attendance" element={<PrivateRoute role="Admin"><MyAttendance /></PrivateRoute>} />
        <Route path="/admin/attendance" element={<PrivateRoute role="Admin"><AttendanceDashboard /></PrivateRoute>} />
        <Route path="/admin/attendance/overall" element={<PrivateRoute role="Admin"><OverallMonthlyAttendance /></PrivateRoute>} />
        <Route path="/admin/attendance/employee/:id/monthly" element={<PrivateRoute role="Admin"><MonthlyAttendance /></PrivateRoute>} />
        <Route path="/admin/salary-automate" element={<PrivateRoute role="Admin"><SalaryAutomate /></PrivateRoute>} />
        <Route path="/admin/settings" element={<PrivateRoute role="Admin"><Settings /></PrivateRoute>} />

        {/* Employee Routes */}
        <Route path="/employee/orders" element={<PrivateRoute role="Employee" requiredPage="Orders"><EmployeeDashboard /></PrivateRoute>} />
        <Route path="/employee/user/:id" element={<PrivateRoute role="Employee" requiredPage="Other Employees"><EmployeeDashboard /></PrivateRoute>} />
        <Route path="/employee/tasks" element={<PrivateRoute role="Employee" requiredPage="Tasks"><Tasks /></PrivateRoute>} />
        <Route path="/employee/settings" element={<PrivateRoute role="Employee" requiredPage="Settings"><Settings /></PrivateRoute>} />
        <Route path="/employee/attendance" element={<PrivateRoute role="Employee" requiredPage="Time Tracking"><MyAttendance /></PrivateRoute>} />
        
        {/* Dynamic Routes */}
        <Route path="/clients" element={<PrivateRoute requiredPage="Clients"><ManageClients /></PrivateRoute>} />
        <Route path="/clients/:id" element={<PrivateRoute requiredPage="Clients"><ClientDetails /></PrivateRoute>} />
        <Route path="/client-orders" element={<PrivateRoute requiredPage="Clients"><ClientOrders /></PrivateRoute>} />
        <Route path="/orders/:id" element={<PrivateRoute><OrderDetails /></PrivateRoute>} />
        <Route path="/quotation" element={<PrivateRoute requiredPage="Quotation"><Quotation /></PrivateRoute>} />
        <Route path="/gst-billing" element={<PrivateRoute requiredPage="GST Billing"><GstBilling /></PrivateRoute>} />
        <Route path="/notifications" element={<PrivateRoute><Notifications /></PrivateRoute>} />
        
        {/* Catch-all Route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
