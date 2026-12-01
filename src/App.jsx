import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Layout from './Layout'
import { AuthProvider } from '@/lib/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Home from '@/pages/Home'
import Pricing from '@/pages/Pricing'
import Stand from '@/pages/Stand'
import Initiatives from '@/pages/Initiatives'
import Products from '@/pages/Products'
import Services from '@/pages/Services'
import Author from '@/pages/Author'
import Work from '@/pages/Work'
import CaseStudy from '@/pages/CaseStudy'
import Funders from '@/pages/Funders'
import Research from '@/pages/Research'
import Paper from '@/pages/Paper'
import PaperPrint from '@/pages/PaperPrint'
import Contact from '@/pages/Contact'
import Login from '@/pages/Login'
import Signup from '@/pages/Signup'
import AuthCallback from '@/pages/AuthCallback'
import Onboarding from '@/pages/Onboarding'
import Dashboard from '@/pages/Dashboard'
import NewCourse from '@/pages/NewCourse'
import CourseBuilder from '@/pages/CourseBuilder'
import Account from '@/pages/Account'

const queryClient = new QueryClient()

function MarketingPage({ children }) {
  return <Layout>{children}</Layout>
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<MarketingPage><Home /></MarketingPage>} />
            <Route path="/pricing" element={<MarketingPage><Pricing /></MarketingPage>} />
            <Route path="/stand" element={<MarketingPage><Stand /></MarketingPage>} />
            <Route path="/initiatives" element={<MarketingPage><Initiatives /></MarketingPage>} />
            <Route path="/products" element={<MarketingPage><Products /></MarketingPage>} />
            <Route path="/author" element={<MarketingPage><Author /></MarketingPage>} />
            <Route path="/services" element={<MarketingPage><Services /></MarketingPage>} />
            <Route path="/work" element={<MarketingPage><Work /></MarketingPage>} />
            <Route path="/work/:slug" element={<MarketingPage><CaseStudy /></MarketingPage>} />
            <Route path="/funders" element={<MarketingPage><Funders /></MarketingPage>} />
            <Route path="/research" element={<MarketingPage><Research /></MarketingPage>} />
            <Route path="/research/:slug" element={<MarketingPage><Paper /></MarketingPage>} />
            <Route path="/research/:slug/print" element={<PaperPrint />} />
            <Route path="/contact" element={<MarketingPage><Contact /></MarketingPage>} />

            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute>
                  <Onboarding />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/new-course"
              element={
                <ProtectedRoute>
                  <NewCourse />
                </ProtectedRoute>
              }
            />
            <Route
              path="/course/:id"
              element={
                <ProtectedRoute>
                  <CourseBuilder />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account"
              element={
                <ProtectedRoute>
                  <Account />
                </ProtectedRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
