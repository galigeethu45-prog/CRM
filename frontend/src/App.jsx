import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import VerifyEmail from './pages/VerifyEmail';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import Pipeline from './pages/Pipeline';
import Contacts from './pages/Contacts';
import Tasks from './pages/Tasks';
import RFQ from './pages/RFQ';
import Orders from './pages/Orders';
import Products from './pages/Products';
import Payments from './pages/Payments';
import Opportunities from './pages/Opportunities';
import WebsiteInquiry from './pages/WebsiteInquiry';
import Automations from './pages/Automations';
import Settings from './pages/Settings';
import DBRecords from './pages/DBRecords';
import OutreachPipeline from './pages/OutreachPipeline';
import FollowUps from './pages/FollowUps';
import FinalOutcome from './pages/FinalOutcome';
import Solutions from './pages/Solutions';
import UserManagement from './pages/UserManagement';

function App() {
  console.log("App.jsx: App component is rendering");
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email/:token" element={<VerifyEmail />} />
        
        <Route path="/app" element={<Layout />}>
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="db-records" element={<DBRecords />} />
          <Route path="outreach" element={<OutreachPipeline />} />
          <Route path="followups" element={<FollowUps />} />
          <Route path="leads" element={<Leads />} />
          <Route path="pipeline" element={<Pipeline />} />
          <Route path="contacts" element={<Contacts />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="rfq" element={<RFQ />} />
          <Route path="orders" element={<Orders />} />
          <Route path="products" element={<Products />} />
          <Route path="opportunities" element={<Opportunities />} />
          <Route path="payments" element={<Payments />} />
          <Route path="final-outcome" element={<FinalOutcome />} />
          <Route path="solutions" element={<Solutions />} />
          <Route path="website-inquiry" element={<WebsiteInquiry />} />
          <Route path="automations" element={<Automations />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        
        <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
