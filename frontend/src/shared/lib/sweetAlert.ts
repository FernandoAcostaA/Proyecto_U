import Swal, { type SweetAlertOptions } from 'sweetalert2'

type AlertIcon = 'warning' | 'question' | 'success' | 'error' | 'info'

const baseOptions: SweetAlertOptions = {
  background: '#111114',
  color: '#f5efe3',
  backdrop: 'rgba(9, 9, 11, 0.78)',
  buttonsStyling: false,
  heightAuto: false,
  customClass: {
    container: 'bh-swal-container',
    popup: 'bh-swal-popup',
    title: 'bh-swal-title',
    htmlContainer: 'bh-swal-text',
    actions: 'bh-swal-actions',
    confirmButton: 'bh-swal-confirm',
    cancelButton: 'bh-swal-cancel',
    icon: 'bh-swal-icon',
  },
}

function withTheme(options: SweetAlertOptions): SweetAlertOptions {
  return {
    ...baseOptions,
    ...options,
    customClass: {
      ...(baseOptions.customClass ?? {}),
      ...(options.customClass ?? {}),
    },
  } as SweetAlertOptions
}

export async function confirmarAccion({
  title,
  text,
  icon = 'warning',
  confirmButtonText = 'Sí, continuar',
  cancelButtonText = 'Cancelar',
}: {
  title: string
  text?: string
  icon?: AlertIcon
  confirmButtonText?: string
  cancelButtonText?: string
}): Promise<boolean> {
  const result = await Swal.fire(
    withTheme({
      title,
      text,
      icon,
      showCancelButton: true,
      confirmButtonText,
      cancelButtonText,
      reverseButtons: true,
      focusCancel: true,
    }),
  )

  return result.isConfirmed
}

export function confirmarCerrarSesion(): Promise<boolean> {
  return confirmarAccion({
    title: '¿Cerrar sesión?',
    text: 'Se cerrará tu sesión en este dispositivo.',
    icon: 'question',
    confirmButtonText: 'Sí, cerrar sesión',
  })
}

export function notificarExito(title: string, text?: string): void {
  const position = typeof window !== 'undefined' && window.innerWidth < 640 ? 'top' : 'top-end'

  void Swal.fire(
    withTheme({
      toast: true,
      position,
      width: 'min(calc(100vw - 2rem), 18rem)',
      icon: 'success',
      title,
      text,
      showConfirmButton: false,
      timer: 2800,
      timerProgressBar: true,
      customClass: {
        popup: 'bh-swal-toast',
        title: 'bh-swal-toast-title',
        htmlContainer: 'bh-swal-toast-text',
      },
    }),
  )
}
