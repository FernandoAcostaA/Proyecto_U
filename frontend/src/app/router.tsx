import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AppLayout } from '@/shared/layout/AppLayout'
import { HomeRedirect } from '@/shared/layout/HomeRedirect'
import { PublicLayout } from '@/shared/layout/PublicLayout'
import { RequireAuth } from '@/shared/layout/RequireAuth'
import { RequireRole } from '@/shared/layout/RequireRole'
import { RequireVerified } from '@/shared/layout/RequireVerified'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage'
import { VerifyEmailPage } from '@/features/auth/pages/VerifyEmailPage'
import { EmailVerifiedPage } from '@/features/auth/pages/EmailVerifiedPage'
import { AgendaPage } from '@/features/agenda/pages/AgendaPage'
import { CajaPage } from '@/features/caja/pages/CajaPage'
import { CalificacionPublicaPage } from '@/features/calificaciones/pages/CalificacionPublicaPage'
import { CalificacionesPage } from '@/features/calificaciones/pages/CalificacionesPage'
import { CatalogoPage } from '@/features/catalogo/pages/CatalogoPage'
import { ConfirmacionReservaPage } from '@/features/catalogo/pages/ConfirmacionReservaPage'
import { CitasPage } from '@/features/citas/pages/CitasPage'
import { ClientesPage } from '@/features/clientes/pages/ClientesPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { EmpleadosPage } from '@/features/empleados/pages/EmpleadosPage'
import { PerfilPage } from '@/features/empleados/pages/PerfilPage'
import { PromocionesPage } from '@/features/promociones/pages/PromocionesPage'
import { MisCitasPage } from '@/features/portal/pages/MisCitasPage'
import { NuevaReservaPage } from '@/features/portal/pages/NuevaReservaPage'
import { ServiciosPage } from '@/features/servicios/pages/ServiciosPage'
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
          <Route path="calificacion/:token" element={<CalificacionPublicaPage />} />
        </Route>

        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />
        <Route path="/recuperar-password" element={<ForgotPasswordPage />} />
        <Route path="/restablecer-password" element={<ResetPasswordPage />} />
        <Route path="/verificar-email" element={<VerifyEmailPage />} />
        <Route path="/email/verificado" element={<EmailVerifiedPage />} />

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
            path="calificaciones"
            element={
              <RequireRole roles={['admin', 'trabajador']}>
                <CalificacionesPage />
              </RequireRole>
            }
          />
          <Route
            path="caja"
            element={
              <RequireRole roles={['admin']}>
                <CajaPage />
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
            path="servicios"
            element={
              <RequireRole roles={['admin']}>
                <ServiciosPage />
              </RequireRole>
            }
          />
          <Route
            path="promociones"
            element={
              <RequireRole roles={['admin']}>
                <PromocionesPage />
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
            path="reservar"
            element={
              <RequireRole roles={['cliente']}>
                <RequireVerified>
                  <NuevaReservaPage />
                </RequireVerified>
              </RequireRole>
            }
          />
          <Route
            path="mis-citas"
            element={
              <RequireRole roles={['cliente']}>
                <RequireVerified>
                  <MisCitasPage />
                </RequireVerified>
              </RequireRole>
            }
          />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  )
}
