# 🚀 CRM Application

A modern, full-featured Customer Relationship Management (CRM) system built with React and Django, featuring AI-powered assistance and comprehensive business automation.

## ✨ Features

### 🎯 Core CRM Functionality
- **Lead Management** - Track and convert prospects
- **Contact Management** - Organize customer relationships  
- **Opportunity Pipeline** - Visual sales funnel
- **Order Processing** - Complete order lifecycle
- **RFQ Management** - Request for quotation handling
- **Task Management** - Team collaboration and follow-ups
- **Payment Tracking** - Financial transaction monitoring

### 🤖 AI-Powered Features
- **AI Copilot Assistant** - Intelligent business insights
- **Automated Workflows** - Smart process automation
- **Predictive Analytics** - Data-driven recommendations

### 🔐 Enterprise Security
- **Role-Based Access Control (RBAC)** - Admin, Manager, User roles
- **Authentication & Authorization** - Secure login system
- **Audit Logging** - Complete activity tracking
- **Email Verification** - Secure user onboarding

### 🎨 Modern User Experience
- **Dark/Light Theme** - Premium UI/UX design
- **Responsive Design** - Mobile-first approach
- **Real-time Search** - Global content search
- **Interactive Dashboard** - Business metrics at a glance

## 🛠️ Technology Stack

### Frontend
- **React 18** with Vite
- **TailwindCSS** for styling
- **Zustand** for state management
- **Axios** for API communication

### Backend
- **Django 4.2** with Django REST Framework
- **PostgreSQL** database
- **Celery** for background tasks
- **Redis** for caching and task queue
- **JWT** authentication

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+
- PostgreSQL
- Redis

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd CRM1
   ```

2. **Backend Setup**
   ```bash
   cd crm_backend
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   
   # Setup environment variables
   cp .env.example .env
   # Edit .env with your database credentials
   
   # Run migrations
   python manage.py migrate
   python manage.py createsuperuser
   ```

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   cp .env.example .env.local
   # Edit .env.local with your API endpoints
   ```

4. **Start the application**
   ```bash
   # Backend (Terminal 1)
   cd crm_backend
   python manage.py runserver
   
   # Frontend (Terminal 2)
   cd frontend
   npm run dev
   ```

5. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:8000
   - Admin Panel: http://localhost:8000/admin

## 📊 User Roles & Permissions

### 👑 Admin
- Full system access
- User management
- System configuration
- All CRUD operations

### 👨‍💼 Manager  
- Department oversight
- Team management
- Advanced reporting
- Most CRUD operations

### 👤 User
- Personal tasks and data
- Basic reporting
- Limited CRUD operations

## 🔧 Configuration

### Environment Variables

**Backend (.env)**
```env
SECRET_KEY=your-secret-key
DEBUG=True
DATABASE_URL=postgresql://user:password@localhost:5432/crm_db
REDIS_URL=redis://localhost:6379/0
```

**Frontend (.env.local)**
```env
VITE_API_URL=http://localhost:8000/api
```

## 📈 Key Business Modules

### 🎯 Sales Pipeline
- Lead capture and qualification
- Opportunity tracking
- Revenue forecasting
- Conversion analytics

### 💼 Customer Management
- 360° customer view
- Communication history
- Relationship mapping
- Satisfaction tracking

### 📋 Order Management
- Quote to cash process
- Inventory integration
- Payment processing
- Fulfillment tracking

### 🤖 Automation Engine
- Workflow automation
- Email sequences
- Task assignments
- Alert systems

## 🔒 Security Features

- JWT-based authentication
- Role-based permissions
- API rate limiting
- Data encryption
- Audit trails
- CORS protection

## 📱 API Documentation

The API follows RESTful principles with comprehensive endpoints:

- **Authentication**: `/api/auth/`
- **Users**: `/api/users/`
- **Leads**: `/api/leads/`
- **Contacts**: `/api/contacts/`
- **Opportunities**: `/api/opportunities/`
- **Orders**: `/api/orders/`
- **Tasks**: `/api/tasks/`

## 🎨 UI/UX Features

### Theme System
- Dynamic dark/light mode
- Consistent design tokens
- Accessibility compliant
- Mobile responsive

### User Experience
- Intuitive navigation
- Real-time notifications
- Drag-and-drop interfaces
- Advanced filtering

## 🚀 Deployment

### AWS EC2 Deployment
1. Launch EC2 instance (Ubuntu 20.04)
2. Install dependencies
3. Configure PostgreSQL and Redis
4. Setup Nginx reverse proxy
5. Configure SSL certificates
6. Deploy application

### Docker Deployment
```bash
docker-compose up -d
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- AI Copilot powered by Google Gemini
- Modern UI inspired by industry best practices
- Security patterns following OWASP guidelines

## 📞 Support

For support and questions:
- Email: support@crmtrack.com
- Documentation: [Wiki](../../wiki)
- Issues: [GitHub Issues](../../issues)

---

**Built with ❤️ for modern businesses**