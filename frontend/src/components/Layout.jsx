import React, { useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Container, Row, Col, Navbar, Nav, Button, Modal, Offcanvas, Collapse } from 'react-bootstrap';
import { LayoutDashboard, Users, ShoppingCart, LogOut, Settings, ClipboardList, UserCheck, Receipt, Package, FileText, Menu, Clock, ChevronDown, ChevronRight, ReceiptIndianRupee } from 'lucide-react';
import NotificationBell from './NotificationBell';

const Layout = ({ children }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const location = useLocation();

  useEffect(() => {
    if (user?.role === 'Employee') {
      const fetchEmployees = async () => {
        try {
          const res = await api.get('/users');
          const otherEmployees = res.data.filter(emp => emp._id !== user._id && emp.role !== 'Admin');
          setEmployees(otherEmployees);
        } catch (error) {
          console.error('Error fetching employees', error);
        }
      };
      fetchEmployees();
    }
    
  }, [user]);

  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    setShowLogoutModal(false);
    logout();
    navigate('/login');
  };

  const renderNavLinks = () => (
    <Nav className="flex-column">
      {user?.role === 'Admin' ? (
        <>
          <NavLink to="/admin/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
            <LayoutDashboard className="me-3" size={20} /> Dashboard
          </NavLink>
          <NavLink to="/admin/orders" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
            <ShoppingCart className="me-3" size={20} /> Orders
          </NavLink>
          <NavLink to="/admin/employees" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
            <Users className="me-3" size={20} /> Employees
          </NavLink>
          <NavLink to="/admin/tasks" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
            <ClipboardList className="me-3" size={20} /> Tasks
          </NavLink>
          <NavLink to="/clients" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
            <UserCheck className="me-3" size={20} /> Clients
          </NavLink>
          <NavLink to="/quotation" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
            <FileText className="me-3" size={20} /> Quotation
          </NavLink>
          <NavLink to="/gst-billing" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
            <ReceiptIndianRupee className="me-3" size={20} /> GST Billing
          </NavLink>
          <NavLink to="/admin/expenses" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
            <Receipt className="me-3" size={20} /> Expenses
          </NavLink>
          <NavLink to="/admin/stack" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
            <Package className="me-3" size={20} /> Manage Stock
          </NavLink>
          <NavLink to="/admin/attendance" className={({ isActive }) => `nav-link ${(isActive || location.pathname === '/admin/my-attendance' || location.pathname === '/admin/salary-automate') ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
            <Clock className="me-3" size={20} /> Time Tracking
          </NavLink>
          <NavLink to="/admin/settings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
            <Settings className="me-3" size={20} /> Settings
          </NavLink>
        </>
      ) : (
        <>
          {(!user.accessiblePages || user.accessiblePages.includes('Orders')) && (
            <NavLink to="/employee/orders" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
              <ShoppingCart className="me-3" size={20} /> My Orders
            </NavLink>
          )}
          {(!user.accessiblePages || user.accessiblePages.includes('Other Employees')) && employees.map(emp => (
            <NavLink key={emp._id} to={`/employee/user/${emp._id}`} state={{ employeeName: emp.name }} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
              <Users className="me-3" size={20} /> {emp.name}
            </NavLink>
          ))}
          {(!user.accessiblePages || user.accessiblePages.includes('Tasks')) && (
            <NavLink to="/employee/tasks" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
              <ClipboardList className="me-3" size={20} /> Tasks
            </NavLink>
          )}
          {(!user.accessiblePages || user.accessiblePages.includes('Clients')) && (
            <NavLink to="/clients" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
              <UserCheck className="me-3" size={20} /> Clients
            </NavLink>
          )}
          {(!user.accessiblePages || user.accessiblePages.includes('Quotation')) && (
            <NavLink to="/quotation" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
              <FileText className="me-3" size={20} /> Quotation
            </NavLink>
          )}
          {(user.accessiblePages && user.accessiblePages.includes('GST Billing')) && (
            <NavLink to="/gst-billing" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
              <ReceiptIndianRupee className="me-3" size={20} /> GST Billing
            </NavLink>
          )}
          {(user.accessiblePages && (user.accessiblePages.includes('Stock Management') || user.accessiblePages.includes('Manage Stock'))) && (
            <NavLink to="/admin/stack" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
              <Package className="me-3" size={20} /> Manage Stock
            </NavLink>
          )}
          {(!user.accessiblePages || user.accessiblePages.includes('Settings')) && (
            <NavLink to="/employee/settings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
              <Settings className="me-3" size={20} /> Settings
            </NavLink>
          )}
          {(!user.accessiblePages || user.accessiblePages.includes('Time Tracking')) && (
            <NavLink to="/employee/attendance" className={({ isActive }) => `nav-link d-none d-md-block ${isActive ? 'active' : ''}`} onClick={() => setShowMobileMenu(false)}>
              <Clock className="me-3" size={20} /> My Time Tracking
            </NavLink>
          )}
        </>
      )}
    </Nav>
  );

  return (
    <Container fluid className="p-0 vh-100 overflow-hidden">
      <Row className="g-0 h-100 flex-nowrap">
        <Col md={2} className="sidebar p-4 d-none d-md-block d-flex flex-column h-100 overflow-y-auto">
          <div>
            <div className="d-flex justify-content-between align-items-center mb-5">
              <h4 className="brand m-0">SAPP Creation</h4>
              {user?.role === 'Employee' && <NotificationBell align="start" />}
            </div>
            {renderNavLinks()}
          </div>
        </Col>
        <Col md={10} className="d-flex flex-column h-100 overflow-hidden">
          <Navbar className="glass-navbar px-4 py-3 d-md-none sticky-top d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center">
              <Navbar.Brand className="brand fw-bold m-0">SAPP Creation</Navbar.Brand>
            </div>
            <div className="d-flex gap-2 align-items-center">
              {user && <NotificationBell align="end" />}
              <Button variant="link" className="p-0 text-secondary d-md-none ms-1" onClick={() => setShowMobileMenu(true)}>
                <Menu size={24} />
              </Button>
            </div>
          </Navbar>
          <div className="p-3 p-md-5 flex-grow-1 overflow-y-auto fade-in pb-5" style={{ backgroundColor: 'var(--bg-color)', paddingBottom: '80px' }}>
            {children}
          </div>

          {/* Mobile Bottom Navigation */}
          <div className="d-md-none fixed-bottom bg-white border-top shadow-lg d-flex justify-content-around py-2" style={{ zIndex: 1050 }}>
            {user?.role === 'Admin' ? (
              <>
                <NavLink to="/admin/dashboard" className={({ isActive }) => `text-center text-decoration-none ${isActive ? 'text-primary' : 'text-muted'}`}>
                  <LayoutDashboard size={24} className="d-block mx-auto mb-1" />
                  <span style={{ fontSize: '0.7rem', fontWeight: 600 }}>Home</span>
                </NavLink>
                <NavLink to="/admin/orders" className={({ isActive }) => `text-center text-decoration-none ${isActive ? 'text-primary' : 'text-muted'}`}>
                  <ShoppingCart size={24} className="d-block mx-auto mb-1" />
                  <span style={{ fontSize: '0.7rem', fontWeight: 600 }}>Orders</span>
                </NavLink>
                <NavLink to="/clients" className={({ isActive }) => `text-center text-decoration-none ${isActive ? 'text-primary' : 'text-muted'}`}>
                  <UserCheck size={24} className="d-block mx-auto mb-1" />
                  <span style={{ fontSize: '0.7rem', fontWeight: 600 }}>Clients</span>
                </NavLink>
                <NavLink to="/admin/settings" className={({ isActive }) => `text-center text-decoration-none ${isActive ? 'text-primary' : 'text-muted'}`}>
                  <Settings size={24} className="d-block mx-auto mb-1" />
                  <span style={{ fontSize: '0.7rem', fontWeight: 600 }}>Settings</span>
                </NavLink>
              </>
            ) : (
              <>
                {(!user.accessiblePages || user.accessiblePages.includes('Orders')) && (
                  <NavLink to="/employee/orders" className={({ isActive }) => `text-center text-decoration-none ${isActive ? 'text-primary' : 'text-muted'}`}>
                    <ShoppingCart size={24} className="d-block mx-auto mb-1" />
                    <span style={{ fontSize: '0.7rem', fontWeight: 600 }}>My Orders</span>
                  </NavLink>
                )}
                {(!user.accessiblePages || user.accessiblePages.includes('Clients')) && (
                  <NavLink to="/clients" className={({ isActive }) => `text-center text-decoration-none ${isActive ? 'text-primary' : 'text-muted'}`}>
                    <UserCheck size={24} className="d-block mx-auto mb-1" />
                    <span style={{ fontSize: '0.7rem', fontWeight: 600 }}>Clients</span>
                  </NavLink>
                )}
                {(!user.accessiblePages || user.accessiblePages.includes('Settings')) && (
                  <NavLink to="/employee/settings" className={({ isActive }) => `text-center text-decoration-none ${isActive ? 'text-primary' : 'text-muted'}`}>
                    <Settings size={24} className="d-block mx-auto mb-1" />
                    <span style={{ fontSize: '0.7rem', fontWeight: 600 }}>Settings</span>
                  </NavLink>
                )}
              </>
            )}
          </div>
        </Col>
      </Row>

      {/* Mobile Side Menu (Offcanvas) */}
      <Offcanvas show={showMobileMenu} onHide={() => setShowMobileMenu(false)} placement="end" className="sidebar">
        <Offcanvas.Header closeButton className="pb-0">
          <Offcanvas.Title className="brand">SAPP Creation</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body className="p-4 pt-4">
          {renderNavLinks()}
        </Offcanvas.Body>
      </Offcanvas>

      {/* Styled Logout Confirmation Modal */}
      <Modal backdrop="static" show={showLogoutModal} onHide={() => setShowLogoutModal(false)} centered size="sm" contentClassName="border-0 rounded-4 shadow-lg">
        <Modal.Body className="p-4 text-center">
          <div className="mb-3 d-flex justify-content-center">
            <div className="bg-danger bg-opacity-10 text-danger p-2 rounded-circle d-flex align-items-center justify-content-center" style={{ width: '60px', height: '60px' }}>
              <LogOut size={28} />
            </div>
          </div>
          <h5 className="fw-bold mb-2">Sign Out</h5>
          <p className="text-muted small mb-4">Are you sure you want to log out?</p>
          <div className="d-flex justify-content-center gap-2">
            <Button variant="light" size="sm" className="px-3 fw-medium w-50" onClick={() => setShowLogoutModal(false)}>Cancel</Button>
            <Button variant="danger" size="sm" className="px-3 fw-medium shadow-sm w-50" onClick={confirmLogout}>Log Out</Button>
          </div>
        </Modal.Body>
      </Modal>
    </Container>
  );
};

export default Layout;
