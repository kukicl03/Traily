import { AuthSplit } from '../features/auth/AuthSplit'
import { LoginForm } from '../features/auth/LoginForm'

export default function LoginPage() {
  return (
    <>
      <title>Prijava – Traily</title>
      <AuthSplit title="Prijavite se" lead="Dnevnik prelazaka, omiljene i praćene staze čekaju vas na istom mestu.">
        <LoginForm />
      </AuthSplit>
    </>
  )
}
