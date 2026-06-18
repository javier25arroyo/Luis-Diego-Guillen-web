import { lazy, Suspense } from 'react'
import { createBrowserRouter, Outlet } from 'react-router-dom'
import { TopBar } from './layout/TopBar'
import { Nav } from './layout/Nav'
import { NewsCarousel } from './layout/NewsCarousel'
import { Footer } from './layout/Footer'

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })))
const AuthorPage = lazy(() => import('./pages/AuthorPage').then((m) => ({ default: m.AuthorPage })))
const SummaPage = lazy(() => import('./pages/SummaPage').then((m) => ({ default: m.SummaPage })))
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })))
const ArticlesPage = lazy(() => import('./pages/ArticlesPage').then((m) => ({ default: m.ArticlesPage })))
const ArticleDetail = lazy(() => import('./pages/ArticleDetail').then((m) => ({ default: m.ArticleDetail })))
const PublicationsPage = lazy(() => import('./pages/PublicationsPage').then((m) => ({ default: m.PublicationsPage })))
const PublicationDetail = lazy(() => import('./pages/PublicationDetail').then((m) => ({ default: m.PublicationDetail })))
const ReviewsPage = lazy(() => import('./pages/ReviewsPage').then((m) => ({ default: m.ReviewsPage })))
const PoliticaPage = lazy(() => import('./pages/PoliticaPage').then((m) => ({ default: m.PoliticaPage })))
const SuscribasePage = lazy(() => import('./pages/SuscribasePage').then((m) => ({ default: m.SuscribasePage })))
const MapaPage = lazy(() => import('./pages/MapaPage').then((m) => ({ default: m.MapaPage })))

const PodcastsPage = lazy(() =>
  import('./pages/MediaListPage').then((m) => ({ default: () => <m.MediaListPage kind="podcast" /> }))
)
const PodcastDetail = lazy(() =>
  import('./pages/MediaDetail').then((m) => ({ default: () => <m.MediaDetail kind="podcast" /> }))
)
const MultimediaPage = lazy(() =>
  import('./pages/MediaListPage').then((m) => ({ default: () => <m.MediaListPage kind="multimedia" /> }))
)
const MultimediaDetail = lazy(() =>
  import('./pages/MediaDetail').then((m) => ({ default: () => <m.MediaDetail kind="multimedia" /> }))
)

function Layout() {
  return (
    <>
      <TopBar />
      <NewsCarousel />
      <Nav />
      <main>
        <Suspense fallback={<div style={{ minHeight: '60vh' }} />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </>
  )
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'autor', element: <AuthorPage /> },
      { path: 'articulos', element: <ArticlesPage /> },
      { path: 'articulos/:slug', element: <ArticleDetail /> },
      { path: 'publicaciones', element: <PublicationsPage /> },
      { path: 'publicaciones/:slug', element: <PublicationDetail /> },
      { path: 'podcasts', element: <PodcastsPage /> },
      { path: 'podcasts/:slug', element: <PodcastDetail /> },
      { path: 'multimedia', element: <MultimediaPage /> },
      { path: 'multimedia/:slug', element: <MultimediaDetail /> },
      { path: 'resenas', element: <ReviewsPage /> },
      { path: 'summa', element: <SummaPage /> },
      { path: 'contacto', element: <ContactPage /> },
      { path: 'politica', element: <PoliticaPage /> },
      { path: 'suscribase', element: <SuscribasePage /> },
      { path: 'mapa', element: <MapaPage /> },
    ],
  },
])
