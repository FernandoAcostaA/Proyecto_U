import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AppLayout } from '@/shared/layout/AppLayout'
import { HomeRedirect } from '@/shared/layout/HomeRedirect'
import { PublicLayout } from '@/shared/layout/PublicLayout'
import { RequireAuth } from '@/shared/layout/RequireAuth'
import { RequireRole } from '@/shared/layout/RequireRole'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { AgendaPage } from '@/features/agenda/pages/AgendaPage'
import { CatalogoPage } from '@/features/catalogo/pages/CatalogoPage'
import { ConfirmacionReservaPage } from '@/features/catalogo/pages/ConfirmacionReservaPage'
import { CitasPage } from '@/features/citas/pages/CitasPage'
import { ClientesPage } from '@/features/clientes/pages/ClientesPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { EmpleadosPage } from '@/features/empleados/pages/EmpleadosPage'
import { PerfilPage } from '@/features/empleados/pages/PerfilPage'
import { MisCitasPage } from '@/features/portal/pages/MisCitasPage'
import { UsuariosPage } from '@/features/usuarios/pages/UsuariosPage'
import { NotFoundPage } from '@/app/NotFoundPage'

function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash)
      window.setTimeout(() => target?.scrollIntoView({ behavior: 'smooth' }), 0)
      return
    }

    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash])

  return null
}

export function AppRouter() {
  return (
    <>
      <ScrollManager />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<CatalogoPage />} />
          <Route path="reserva/confirmada" element={<ConfirmacionReservaPage />} />
        </Route>

        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />

        <Route
          path="/app"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<HomeRedirect />} />
          <Route
            path="dashboard"
            element={
              <RequireRole roles={['admin']}>
                <DashboardPage />
              </RequireRole>
            }
          />
          <Route
            path="agenda"
            element={
              <RequireRole roles={['admin', 'trabajador']}>
                <AgendaPage />
              </RequireRole>
            }
          />
          <Route
            path="citas"
            element={
              <RequireRole roles={['admin', 'trabajador']}>
                <CitasPage />
              </RequireRole>
            }
          />
          <Route
            path="clientes"
            element={
              <RequireRole roles={['admin']}>
                <ClientesPage />
              </RequireRole>
            }
          />
          <Route
            path="empleados"
            element={
              <RequireRole roles={['admin']}>
                <EmpleadosPage />
              </RequireRole>
            }
          />
          <Route
            path="usuarios"
            element={
              <RequireRole roles={['admin']}>
                <UsuariosPage />
              </RequireRole>
            }
          />
          <Route
            path="perfil"
            element={
              <RequireRole roles={['trabajador']}>
                <PerfilPage />
              </RequireRole>
            }
          />
          <Route
            path="mis-citas"
            element={
              <RequireRole roles={['cliente']}>
                <MisCitasPage />
              </RequireRole>
            }
          />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  )
}
