import { AuthSplit } from '../features/auth/AuthSplit'
import { RegisterForm } from '../features/auth/RegisterForm'

export default function RegisterPage() {
  return (
    <>
      <title>Registracija – Traily</title>
      <AuthSplit
        stickyPhoto
        title="Napravite nalog"
        lead="Svaki nalog počinje kao planinar: beležite prelaske, ocenjujete staze i pratite prognozu na vrhu. Ulogu autora odobrava administrator."
      >
        <RegisterForm />
      </AuthSplit>
    </>
  )
}
