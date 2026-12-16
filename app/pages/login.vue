<script setup lang="ts">
import {
  LockKeyhole,
  UserRound,
  ArrowRight,
  ShieldCheck,
  MessageCircleHeart,
  LifeBuoy
} from '@lucide/vue'
import { loginSchema } from '~/lib/validation'
import { parseApiError } from '~/lib/apiErrors'
import { useService } from '~/stores/service'

definePageMeta({ layout: 'login' })
useHead({ title: 'Masuk' })
const openHelp = inject<() => void>(
  'openLandingHelp',
  () => {}
)
const api = useApi()
const auth = useAuth()
const service = useService()
const route = useRoute()
const router = useRouter()
const username = ref('')
const password = ref('')
const checkingSession = ref(true)
const busy = ref(false)
const errorMessage = ref('')
const errors = ref<Record<string, string>>({})
const retryAfter = ref(0)
let retryTimer: ReturnType<typeof setInterval> | undefined
const schema = loginSchema
const state = reactive({ username, password })
const stay = computed(() => {
  const next = route.query.next
  return next === '/akun' || next === '/lapor/rahasia' || next === '/konsultasi' || next === '/konsultasi-saya' ? next : '/dashboard'
})

onMounted(async () => {
  if (await auth.refresh()) {
    await router.replace(stay.value)
  } else {
    checkingSession.value = false
  }
})
onBeforeUnmount(() => {
  if (retryTimer) clearInterval(retryTimer)
  password.value = ''
})

function onInvalid(event: {
  errors: { name?: string, message: string }[]
}) {
  errors.value = {}

  for (const issue of event.errors) {
    if (issue.name) {
      errors.value[issue.name] = issue.message
    }
  }

  const first = event.errors[0]?.name

  if (first) {
    document.getElementById('login-' + first)?.focus()
  }
}

async function onValid() {
  const result = loginSchema.safeParse({ username: username.value, password: password.value })
  if (!result.success) return
  await submit(result.data.username, result.data.password)
}



async function submit(user: string, secret: string) {
  // Mencegah submit ganda dan percobaan saat rate limiting
  if (busy.value || retryAfter.value > 0) return

  busy.value = true
  errorMessage.value = ''
  errors.value = {}
  retryAfter.value = 0

  if (retryTimer) clearInterval(retryTimer)

  try {
    await api.csrf()

    const response = await api.login(user, secret)
    const profile = response.data

    if (
      !profile?.public_id ||
      !profile.roles?.length ||
      !profile.username ||
      !profile.school?.code
    ) {
      throw new Error(
        'Profil akun belum lengkap. Hubungi admin sekolah.'
      )
    }

    const restored = await auth.refresh()

    if (!restored || restored.public_id !== profile.public_id) {
      throw new Error(
        'Sesi belum dapat diperiksa. Coba masuk kembali.'
      )
    }

    password.value = ''

    await router.replace(stay.value)

  } catch (error) {
    const parsed = parseApiError(error)

    errors.value = parsed.fields
    errorMessage.value = parsed.message

    const response = error as {
      status?: number
      statusCode?: number
      response?: Response
    }

    const status = Number(
      response.status ??
      response.statusCode ??
      response.response?.status
    )

    if (status === 401) {
      errorMessage.value =
        'Username atau kata sandi belum sesuai. Jika akunmu memerlukan verifikasi tambahan, hubungi admin sekolah.'

      auth.clear()
    }

    if (status === 419) {
      errorMessage.value =
        'Sesi keamanan perlu diperbarui. Tekan masuk lagi untuk mencoba kembali.'

      auth.clear()
    }

    if (status === 429) {
      retryAfter.value = Math.min(
        300,
        Math.max(
          1,
          Number(
            response.response?.headers.get('Retry-After')
          ) || 60
        )
      )

      retryTimer = setInterval(() => {
        retryAfter.value = Math.max(
          0,
          retryAfter.value - 1
        )

        if (!retryAfter.value && retryTimer) {
          clearInterval(retryTimer)
        }
      }, 1000)
    }

    password.value = ''

  } finally {
    busy.value = false
  }
}


</script>


<template>
  <AppLoading v-if="checkingSession" label="Memeriksa sesi" />
  <section v-else class="login-grid">

    <!-- LEFT PANEL: NARA BRAND -->
    <aside class="brand-panel">

      <div class="decoration decoration-one" />
      <div class="decoration decoration-two" />
      <div class="decoration decoration-three" />

      <div class="brand-content">

        <div class="brand-label">
          <ShieldCheck :size="17" />
          Narasi Anak, Ruang Aman
        </div>

        <div class="mascot-stage">
          <div class="mascot-circle" />

          <NaruMascot
            :pose="0"
            alt="Naru menyambutmu"
            class="login-mascot"
          />
        </div>

        <div class="brand-copy">
          <h2>
            Suaramu berharga.
            <br />
            Kamu tidak sendiri.
          </h2>

          <p>
            Ruang aman untuk bercerita, didengar,
            dan mendapatkan dukungan.
          </p>
        </div>

        <div v-if="service.school" class="school-badge">
          <MessageCircleHeart :size="18" />
          {{ service.school }}
        </div>

      </div>

    </aside>

    <!-- RIGHT PANEL: LOGIN FORM -->
    <div class="form-panel">
      <div class="form-content">

        <div class="form-heading">
          <h1>Masuk ke NARA</h1>
          <p>
            Hai, senang bertemu denganmu lagi.
            Masuk menggunakan akun sekolahmu.
          </p>
        </div>

        <UForm
          :schema="schema"
          :state="state"
          :validate-on="[]"
          novalidate
          class="auth-form"
          @error="onInvalid"
          @submit="onValid"
        >

          <AppInput
            id="login-username"
            v-model="username"
            name="username"
            label="Username atau NIS"
            placeholder="Masukkan username atau NIS"
            autocomplete="username"
            :leading-icon="UserRound"
            required
            :disabled="busy"
            :error="errors.username"
            @update:model-value="errors.username = ''"
          />

          <AppPasswordInput
            id="login-password"
            v-model="password"
            name="password"
            label="Kata sandi"
            placeholder="Masukkan kata sandi"
            autocomplete="current-password"
            :leading-icon="LockKeyhole"
            required
            :disabled="busy"
            :error="errors.password"
            @update:model-value="errors.password = ''"
          />

          <AppAlert
            v-if="errorMessage"
            role="alert"
          >
            {{ errorMessage }}
          </AppAlert>

          <AppAlert
            v-if="retryAfter > 0"
            role="status"
          >
            Coba lagi dalam {{ retryAfter }} detik.
            Menunggu tidak akan mengirim ulang data.
          </AppAlert>

          <AppButton
            type="submit"
            :disabled="busy || retryAfter > 0"
            class="auth-submit"
          >
            <AppLoading
              v-if="busy"
              label="Memeriksa akun"
            />

            <span>
              {{
                busy
                  ? 'Memeriksa…'
                  : retryAfter
                    ? 'Tunggu sebentar'
                    : 'Masuk'
              }}
            </span>

            <ArrowRight
              v-if="!busy && !retryAfter"
              :size="19"
            />

          </AppButton>

        </UForm>

        <div class="account-info">
          <p>Kesulitan masuk atau belum memiliki akun?</p>
          <strong>Hubungi administrator sekolah.</strong>

          <NuxtLink
            to="/aktivasi"
            class="activation-link"
          >
            Informasi aktivasi akun
          </NuxtLink>
        </div>

        <div class="form-divider" />

        <button
          type="button"
          class="support-link"
          @click="openHelp()"
        >
          <LifeBuoy :size="18" />
          Butuh bantuan? Kami siap mendengarkan.
        </button>

      </div>
    </div>

  </section>
</template>



<style scoped>
.login-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 48px;
  width: 100%;
  min-height: 610px;
}

/* =========================
   BRAND PANEL
========================= */

.brand-panel {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  isolation: isolate;
  background: var(--color-mint);
  border: 1px solid #d3e5dc;
  border-radius: var(--radius-card);
  padding: 42px 32px;
}

.brand-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 24px;
  width: 100%;
  max-width: 450px;
}

.brand-label {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 700;
  color: #286b5d;
  text-transform: uppercase;
  letter-spacing: 1.1px;
}

/* =========================
   MASCOT
========================= */

.mascot-stage {
  position: relative;
  display: grid;
  place-items: center;
  width: 260px;
  height: 260px;
}

.mascot-circle {
  position: absolute;
  width: 230px;
  height: 230px;
  border-radius: 50%;
  background: #cde4d8;
}

.login-mascot {
  position: relative;
  z-index: 1;
  width: 220px;
  max-width: 100%;
  height: auto;
  object-fit: contain;
}

/* =========================
   BRAND MESSAGE
========================= */

.brand-copy h2 {
  margin: 0;
  color: var(--color-heading);
  font-size: clamp(28px, 2.6vw, 40px);
  line-height: 1.18;
  font-weight: 800;
  letter-spacing: -1.2px;
}

.brand-copy p {
  max-width: 330px;
  margin: 16px auto 0;
  color: #4e7469;
  font-size: 15px;
  line-height: 1.8;
}

.school-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px 20px;
  background: rgb(255 255 255 / 75%);
  color: #006e64;
  border: 1px solid rgb(255 255 255 / 90%);
  border-radius: 100px;
  font-size: 13px;
  font-weight: 700;
}

/* =========================
   DECORATIONS
========================= */

.decoration {
  position: absolute;
  z-index: 0;
  border-radius: 50%;
  pointer-events: none;
}

.decoration-one {
  width: 100px;
  height: 100px;
  background: #f2deb0;
  top: -28px;
  left: -22px;
}

.decoration-two {
  width: 110px;
  height: 110px;
  background: #d0bae6;
  right: -38px;
  bottom: 28px;
}

.decoration-three {
  width: 26px;
  height: 26px;
  background: #f2deb0;
  top: 22%;
  right: 13%;
}

/* =========================
   FORM PANEL
========================= */

.form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
}

.form-content {
  width: 100%;
  max-width: 440px;
}

.form-heading {
  margin-bottom: 32px;
}

.form-heading h1 {
  margin: 0;
  color: var(--color-heading);
  font-size: clamp(32px, 3vw, 44px);
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -1.4px;
}

.form-heading p {
  margin: 14px 0 0;
  color: #58736d;
  font-size: 15px;
  line-height: 1.7;
}

/* =========================
   FORM ELEMENTS
========================= */

.auth-form {
  display: grid;
  gap: 22px;
}

.auth-form :deep(input) {
  min-height: 52px;
  border-radius: 12px;
  font-size: 16px;
}

.auth-form :deep(input:focus-visible) {
  outline: 2px solid #007b74;
  outline-offset: 2px;
}

.auth-submit {
  width: 100%;
  min-height: 54px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border-radius: 13px;
  font-size: 15px;
  font-weight: 700;
  margin-top: 4px;
}

/* =========================
   ACCOUNT INFORMATION
========================= */

.account-info {
  margin-top: 24px;
  text-align: center;
  color: #58736d;
  font-size: 13px;
  line-height: 1.8;
}

.account-info p {
  margin: 0;
}

.account-info strong {
  display: block;
  color: #004345;
  font-weight: 700;
}

.activation-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: #007b74;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.form-divider {
  height: 1px;
  background: #dce5df;
  margin: 16px 0;
}

.support-link {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  border: none;
  background: transparent;
  color: #007b74;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.support-link:hover {
  color: #004345;
}

.support-link:focus-visible,
.activation-link:focus-visible {
  outline: 3px solid #007b74;
  outline-offset: 3px;
  border-radius: 6px;
}

/* =========================
   TABLET
========================= */

@media (max-width: 1023px) {
  .login-grid {
    gap: 16px;
    min-height: 560px;
  }

  .brand-panel {
    padding: 32px 20px;
  }

  .form-panel {
    padding: 32px 8px;
  }

  .mascot-stage {
    width: 210px;
    height: 210px;
  }

  .mascot-circle {
    width: 190px;
    height: 190px;
  }

  .login-mascot {
    width: 180px;
  }
}

/* =========================
   MOBILE
========================= */

@media (max-width: 767px) {
  .login-grid {
    grid-template-columns: 1fr;
    gap: 24px;
    min-height: auto;
  }

  .brand-panel {
    border-radius: 24px;
    padding: 16px;
  }

  .brand-content {
    display: grid;
    grid-template-columns: 90px 1fr;
    gap: 8px 16px;
    text-align: left;
    max-width: 100%;
  }

  .brand-label {
    display: none;
  }

  .mascot-stage {
    grid-column: 1;
    grid-row: 1 / 3;
    width: 90px;
    height: 100px;
  }

  .mascot-circle {
    width: 86px;
    height: 86px;
  }

  .login-mascot {
    width: 90px;
  }

  .brand-copy {
    grid-column: 2;
  }

  .brand-copy h2 {
    font-size: 21px;
    line-height: 1.25;
    letter-spacing: -0.7px;
  }

  .brand-copy p {
    display: none;
  }

  .school-badge {
    grid-column: 2;
    justify-content: flex-start;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: 0;
    font-size: 11px;
  }

  .school-badge :deep(svg) {
    display: none;
  }

  .form-panel {
    padding: 8px 0 20px;
  }

  .form-content {
    max-width: 100%;
  }

  .form-heading {
    margin-bottom: 24px;
  }

  .form-heading h1 {
    font-size: 32px;
  }

  .form-heading p {
    font-size: 16px;
  }

  .auth-form {
    gap: 18px;
  }

  .decoration-one {
    width: 60px;
    height: 60px;
  }

  .decoration-two {
    width: 65px;
    height: 65px;
    bottom: -28px;
    right: -18px;
  }

  .decoration-three {
    display: none;
  }
}
</style>

