import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Layout from './Layout'
import { AuthProvider } from '@/lib/AuthContext'
import Home from '@/pages/Home'
import Stand from '@/pages/Stand'
import Theme from "./pages/Theme";
import Commitments from '@/pages/Commitments'
import { Privacy, Terms, Refunds } from '@/pages/Legal'
import HelpConnectClaude from '@/pages/HelpConnectClaude'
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
import Experts from '@/pages/Experts'
import Partners from '@/pages/Partners'
import Login from '@/pages/Login'
import Signup from '@/pages/Signup'
import AuthCallback from '@/pages/AuthCallback'
import SetPassword from '@/pages/SetPassword'
import { isStandalone } from '@/portal/pwa'
import VerifyInvoice from '@/pages/VerifyInvoice'
import Portal from '@/portal/Portal'
import SeoManager from '@/seo/SeoManager'
import { FunnelPage, FormPage, OfferPage } from '@/pages/MarketingPublic'

const queryClient = new QueryClient()

function MarketingPage({ children }) {
  return <Layout>{children}</Layout>
}

// The installed Mail app is the portal only: any public-website address opens the inbox instead.
const APP_PREFIXES = ['/portal', '/login', '/signup', '/auth', '/set-password']
function StandaloneGuard() {
  const { pathname } = useLocation()
  if (isStandalone() && !APP_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'))) return <Navigate to="/portal/mail" replace />
  return null
}

export function AppRoutes() {
  return (
    <>
      <StandaloneGuard />
      <SeoManager />
      <Routes>
            <Route path="/" element={<MarketingPage><Home /></MarketingPage>} />
            <Route path="/pricing" element={<Navigate to="/author#pricing" replace />} />
            <Route path="/about" element={<MarketingPage><Stand /></MarketingPage>} />
            <Route path="/stand" element={<Navigate to="/about" replace />} />
            <Route path="/theme" element={<MarketingPage><Theme /></MarketingPage>} />
          <Route path="/privacy" element={<MarketingPage><Privacy /></MarketingPage>} />
          <Route path="/terms" element={<MarketingPage><Terms /></MarketingPage>} />
          <Route path="/refunds" element={<MarketingPage><Refunds /></MarketingPage>} />
          <Route path="/help/connect-claude" element={<MarketingPage><HelpConnectClaude /></MarketingPage>} />
          <Route path="/commitments" element={<MarketingPage><Commitments /></MarketingPage>} />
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
            <Route path="/experts" element={<MarketingPage><Experts /></MarketingPage>} />
            <Route path="/partners" element={<MarketingPage><Partners /></MarketingPage>} />

            <Route path="/f/:slug/:step?" element={<FunnelPage />} />
            <Route path="/subscribe/:slug" element={<FormPage />} />
            <Route path="/preorder/:slug" element={<OfferPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/set-password" element={<SetPassword />} />
            <Route path="/verify/:token" element={<VerifyInvoice />} />
            <Route path="/portal/*" element={<Portal />} />
            {/* old Builder addresses */}
            {['/dashboard', '/account', '/onboarding', '/new-course'].map((p) => <Route key={p} path={p} element={<Navigate to="/portal" replace />} />)}
            <Route path="/course/:id" element={<Navigate to="/portal" replace />} />
          </Routes>
    </>
  )
}

export const queryClient2 = queryClient

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
