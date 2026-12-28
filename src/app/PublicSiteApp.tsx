import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '@app/providers/AuthContext';
import { ToastProvider } from '@app/providers/ToastContext';
import { MaintenanceGate } from '@app/router/MaintenanceGate';
import { SeoProvider } from '@modules/seo';
import { ErrorBoundary } from '@shared/components/ErrorBoundary';
import {
  ForbiddenPage,
  NotFoundPage,
  ServiceUnavailablePage,
} from '@shared/components/HttpErrorPage';
import { Preloader } from '@shared/components/Preloader';
import { resolveAppHref } from '@shared/utils/siteUrls';

const LandingPage = lazy(() => import('@modules/public-site/pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const AboutPage = lazy(() => import('@modules/public-site/pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const CareersPage = lazy(() => import('@modules/public-site/pages/CareersPage').then((m) => ({ default: m.CareersPage })));
const ContactPage = lazy(() => import('@modules/public-site/pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const FeaturesPage = lazy(() => import('@modules/public-site/pages/FeaturesPage').then((m) => ({ default: m.FeaturesPage })));
const PricingPage = lazy(() => import('@modules/public-site/pages/PricingPage').then((m) => ({ default: m.PricingPage })));
const ProductPage = lazy(() => import('@modules/public-site/pages/ProductPage').then((m) => ({ default: m.ProductPage })));
const ResourcesPage = lazy(() => import('@modules/public-site/pages/ResourcesPage').then((m) => ({ default: m.ResourcesPage })));
const BlogIndexPage = lazy(() => import('@modules/blog/pages/BlogIndexPage').then((m) => ({ default: m.BlogIndexPage })));
const BlogPostPage = lazy(() => import('@modules/blog/pages/BlogPostPage').then((m) => ({ default: m.BlogPostPage })));
const PrivacyPolicyPage = lazy(() => import('@modules/public-site/pages/LegalPages').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(() => import('@modules/public-site/pages/LegalPages').then((m) => ({ default: m.TermsPage })));
const SecurityPage = lazy(() => import('@modules/public-site/pages/LegalPages').then((m) => ({ default: m.SecurityPage })));
const CookiePolicyPage = lazy(() => import('@modules/public-site/pages/LegalPages').then((m) => ({ default: m.CookiePolicyPage })));

/**
 * If someone visits an authenticated or tokenized app path on the public marketing host,
 * cleanly hand off to the configured workspace app origin (`VITE_APP_URL`).
 */
function RedirectToAppOrigin() {
  const location = useLocation();
  const target = resolveAppHref(`${location.pathname}${location.search}`);

  useEffect(() => {
    if (target.external) {
      window.location.replace(target.href);
    }
  }, [target]);

  if (!target.external) {
    return <Navigate to="/" replace />;
  }

  return <Preloader label="Opening workspace..." />;
}

/**
 * Lightweight marketing entrypoint (`public.html` / `tynbook.com`).
 * Ships zero workspace, invoicing, or accounting bundles so public pages
 * achieve fast LCP and optimal SEO crawl performance.
 */
export function PublicSiteApp() {
  return (
    <ErrorBoundary fullScreen>
      <AuthProvider>
        <BrowserRouter>
          <SeoProvider>
            <ToastProvider>
              <MaintenanceGate>
                <Suspense fallback={<Preloader />}>
                  <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/welcome" element={<Navigate to="/" replace />} />
                    <Route path="/product" element={<ProductPage />} />
                    <Route path="/product/:slug" element={<ProductPage />} />
                    <Route path="/features" element={<FeaturesPage />} />
                    <Route path="/pricing" element={<PricingPage />} />
                    <Route path="/resources" element={<ResourcesPage />} />
                    <Route path="/tools" element={<ResourcesPage />} />
                    <Route path="/tools/:toolSlug" element={<ResourcesPage />} />
                    <Route path="/blog" element={<BlogIndexPage />} />
                    <Route path="/blog/:slug" element={<BlogPostPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/careers" element={<CareersPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/privacy" element={<PrivacyPolicyPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="/security" element={<SecurityPage />} />
                    <Route path="/cookies" element={<CookiePolicyPage />} />

                    <Route path="/auth/*" element={<RedirectToAppOrigin />} />
                    <Route path="/login" element={<RedirectToAppOrigin />} />
                    <Route path="/forgot-password" element={<RedirectToAppOrigin />} />
                    <Route path="/reset-password" element={<RedirectToAppOrigin />} />
                    <Route path="/verify-email" element={<RedirectToAppOrigin />} />
                    <Route path="/invite/*" element={<RedirectToAppOrigin />} />
                    <Route path="/i/*" element={<RedirectToAppOrigin />} />
                    <Route path="/c/*" element={<RedirectToAppOrigin />} />
                    <Route path="/r/*" element={<RedirectToAppOrigin />} />
                    <Route path="/org/*" element={<RedirectToAppOrigin />} />
                    <Route path="/dashboard" element={<RedirectToAppOrigin />} />

                    <Route path="/403" element={<ForbiddenPage surface="public" />} />
                    <Route path="/404" element={<NotFoundPage surface="public" />} />
                    <Route path="/503" element={<ServiceUnavailablePage surface="public" />} />

                    <Route path="*" element={<NotFoundPage surface="public" />} />
                  </Routes>
                </Suspense>
              </MaintenanceGate>
            </ToastProvider>
          </SeoProvider>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
