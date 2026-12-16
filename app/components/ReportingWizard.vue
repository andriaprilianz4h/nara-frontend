<script setup lang="ts">
import { z } from "zod";
import { parseApiError } from "~/lib/apiErrors";
import { useService } from "~/stores/service";

const props = defineProps<{ mode: 'anonymous' | 'confidential' }>();

const api = useApi();
const auth = useAuth();
const service = useService();
const router = useRouter();
const help = useTemplateRef("help");
const stepHeading = ref<HTMLElement>();
const submitError = ref<HTMLElement>();

const option = z.object({
  code: z.string().min(1),
  label: z.string().min(1),
});

const refsSchema = z.object({
  categories: z.array(option),
  reporter_types: z.array(option),
  incident_locations: z.array(option),
});

const receiptSchema = z.object({
  report_no: z.string().min(1),
  key: z.string().min(1).optional(),
  status: z.literal('SUBMITTED').optional(),
});

const references = shallowRef<z.infer<typeof refsSchema>>();
const receipt = shallowRef<z.infer<typeof receiptSchema>>();

const steps = ["Tentang", "Kejadian", "Cerita", "Bukti", "Tinjau"];
const step = ref(1);

const category = ref("");
const reporterType = ref("");
const location = ref("");
const narrative = ref("");
const urgent = ref<boolean | null>(null);
const conflict = ref<boolean | null>(null);
const confirmed = ref(false);

const loading = ref(true);
const sending = ref(false);
const uncertain = ref(false);
const error = ref("");
const fields = ref<Record<string, string>>({});
const accessChecking = ref(props.mode === 'confidential');
const accessError = ref('');
const accountId = ref('');

let disposed = false;

const reporterIcons: Record<string, string> = {
  SELF: "UserRound",
  FRIEND: "Heart",
  WITNESS: "School",
  INDIRECT: "Heart",
  OTHER: "Sparkle",
};

function reporterIcon(code: string) {
  return (reporterIcons[code] || "Heart") as
    | "UserRound"
    | "Heart"
    | "School"
    | "Sparkle";
}

function referenceLabel(
  items: Array<{ code: string; label: string }> | undefined,
  code: string,
) {
  return items?.find((item) => item.code === code)?.label || "Belum tahu";
}

function clearSensitive() {
  narrative.value = "";
  receipt.value = undefined;
  category.value = "";
  reporterType.value = "";
  location.value = "";
  urgent.value = null;
  conflict.value = null;
  confirmed.value = false;
  fields.value = {};
  error.value = "";
}

async function quickExit() {
  disposed = true;
  clearSensitive();
  await router.replace("/");
}

async function loadReferences() {
  loading.value = true;
  error.value = "";
  references.value = undefined;

  try {
    const result = await api.reportReferences();
    if (disposed) return;

    const parsed = refsSchema.safeParse(result.data);

    if (
      !parsed.success ||
      !parsed.data.categories.length ||
      !parsed.data.reporter_types.length
    ) {
      throw new Error("Referensi tidak lengkap");
    }

    references.value = parsed.data;
  } catch (cause) {
    if (!disposed) {
      error.value =
        cause instanceof Error && cause.message === "Referensi tidak lengkap"
          ? "Pilihan pelaporan belum tersedia."
          : parseApiError(cause).message;
    }
  } finally {
    loading.value = false;
  }
}

function validateStep(current: number) {
  fields.value = {};

  if (current === 1) {
    if (
      !references.value?.reporter_types.some(
        (item) => item.code === reporterType.value,
      )
    ) {
      fields.value.reporter_type = "Pilih posisi pelapor.";
    }

    if (urgent.value === null) {
      fields.value.urgent = "Pilih salah satu jawaban.";
    }
  }

  if (current === 2) {
    if (
      !references.value?.categories.some((item) => item.code === category.value)
    ) {
      fields.value.category = "Pilih kategori kejadian.";
    }

    if (
      location.value &&
      !references.value?.incident_locations.some(
        (item) => item.code === location.value,
      )
    ) {
      fields.value.location = "Pilih lokasi yang tersedia.";
    }
  }

  if (current === 3) {
    if (!narrative.value.trim() || narrative.value.length > 10000) {
      fields.value.narrative =
        "Isi cerita wajib diisi, maksimal 10.000 karakter.";
    }

    if (conflict.value === null) {
      fields.value.conflict = "Pilih salah satu jawaban.";
    }
  }

  return !Object.keys(fields.value).length;
}

async function focusStep() {
  await nextTick();
  stepHeading.value?.focus();
  stepHeading.value?.scrollIntoView({
    behavior: "auto",
    block: "nearest",
  });
}

async function nextStep() {
  if (!validateStep(step.value)) return;

  if (step.value < steps.length) {
    step.value++;
    confirmed.value = false;
    error.value = "";
    await focusStep();
  }
}

async function previousStep() {
  if (step.value > 1 && !sending.value && !uncertain.value) {
    step.value--;
    confirmed.value = false;
    fields.value = {};
    error.value = "";
    await focusStep();
  }
}

async function submit() {
  if (
    sending.value ||
    uncertain.value ||
    receipt.value ||
    !service.reporting ||
    !references.value ||
    step.value !== 5 ||
    !confirmed.value ||
    disposed ||
    (props.mode === 'confidential' && (!accountId.value || auth.user?.public_id !== accountId.value))
  )
    return;

  for (const current of [1, 2, 3]) {
    if (!validateStep(current)) {
      step.value = current;
      await focusStep();
      return;
    }
  }

  error.value = "";
  sending.value = true;

  try {
    if (props.mode === 'confidential') {
      await api.csrf();
      if (disposed || !accountId.value || auth.user?.public_id !== accountId.value) return;
    }
    const payload = {
      category: category.value,
      reporter_type: reporterType.value,
      narrative: narrative.value,
      ...(location.value ? { location: location.value } : {}),
      urgent: urgent.value === true,
      conflict: conflict.value === true,
    };
    const result = props.mode === 'confidential'
      ? await api.confidentialReport(payload)
      : await api.anonymousReport(payload);

    if (disposed || (props.mode === 'confidential' && auth.user?.public_id !== accountId.value)) return;

    const parsed = receiptSchema.safeParse(result.data);

    if (!parsed.success || (props.mode === 'anonymous' && !parsed.data.key) ||
      (props.mode === 'confidential' && parsed.data.status !== 'SUBMITTED')) {
      throw new Error("Konfirmasi belum lengkap");
    }

    clearSensitive();
    receipt.value = parsed.data;
    await focusStep();
  } catch (cause) {
    if (disposed) return;

    const parsed = parseApiError(cause);
    fields.value = parsed.fields;

    const status =
      (cause as { status?: number; statusCode?: number })?.status ??
      (cause as { statusCode?: number })?.statusCode;

    uncertain.value = !status || (status >= 500 && status !== 503) || status === 408;

    if (props.mode === 'confidential' && status === 401) {
      clearSensitive();
      auth.clear();
      await router.replace({ path: '/login', query: { next: '/lapor/rahasia' } });
      return;
    }
    error.value = status === 503
      ? "Pengiriman laporan belum tersedia. Ceritamu belum tersimpan. Hubungi sekolah melalui Bantuan langsung jika kamu membutuhkan bantuan."
      : uncertain.value
        ? "Status pengiriman belum dapat dipastikan. Jangan langsung mengirim ulang laporan."
        : parsed.message;
    await nextTick();
    submitError.value?.focus();
    submitError.value?.scrollIntoView({ behavior: "auto", block: "nearest" });
  } finally {
    sending.value = false;
  }
}

onMounted(async () => {
  if (props.mode === 'confidential') {
    const profile = await auth.refresh();
    accessChecking.value = false;
    if (disposed) return;
    if (!profile) {
      await router.replace({ path: '/login', query: { next: '/lapor/rahasia' } });
      return;
    }
    if (!profile.roles.includes('STUDENT')) {
      accessError.value = 'Formulir ini hanya tersedia untuk akun siswa.';
      return;
    }
    accountId.value = profile.public_id;
  }
  await loadReferences();
});

watch(() => auth.user?.public_id, id => {
  if (props.mode === 'confidential' && accountId.value && id !== accountId.value) {
    clearSensitive();
    accountId.value = '';
    void router.replace({ path: '/login', query: { next: '/lapor/rahasia' } });
  }
});

onBeforeUnmount(() => {
  disposed = true;
  clearSensitive();
});
</script>

<template>
  <div class="anonymous-page">
    <!-- Header -->
    <header class="anonymous-header">
      <AppLogo />
      <button type="button" class="exit-button" @click="quickExit">
        Keluar cepat
      </button>
    </header>

    <main class="anonymous-main">
      <!-- Hero -->
      <section class="story-hero">
        <div>
          <div class="story-mode">
            <AppIcon name="ShieldCheck" :size="18" />
            {{ mode === 'anonymous' ? 'Bercerita tanpa nama' : 'Bercerita dengan akun' }}
          </div>
          <h1>Ini ruang aman untukmu.</h1>
          <p>
            Ceritakan apa yang terjadi dengan caramu sendiri.
            {{ mode === 'anonymous' ? 'Kamu tidak perlu menyebutkan namamu.' : 'Identitas akunmu hanya dapat diakses petugas yang berwenang.' }}
          </p>
        </div>

        <div class="hero-mascot">
          <NaruMascot :pose="1" />
        </div>
      </section>

      <!-- Bantuan -->
      <AppAlert>
        Jika kamu dalam bahaya, segera temui orang dewasa yang kamu percaya.
        Jangan menunggu laporan diproses.

        <button type="button" class="help-link" @click="help?.open()">
          Bantuan langsung
        </button>
      </AppAlert>

      <AppAlert v-if="!service.reporting && !receipt" role="status">
        Pelaporan online belum aktif. Kamu dapat melihat formulir, tetapi belum
        dapat mengirim laporan.
      </AppAlert>

      <div v-if="accessChecking" role="status"><AppLoading /> Memeriksa sesi...</div>
      <AppAlert v-else-if="accessError" role="alert">{{ accessError }}</AppAlert>

      <!-- Konfirmasi berhasil -->
      <section v-else-if="receipt" class="wizard-card receipt">
        <div class="success-icon">
          <AppIcon name="ShieldCheck" :size="36" />
        </div>

        <h2 ref="stepHeading" tabindex="-1">
          Terima kasih sudah berani bercerita!
        </h2>

        <p>
          {{ mode === 'anonymous' ? 'Laporanmu sudah tersimpan. Catat nomor dan kunci akses berikut dengan aman.' : 'Laporanmu sudah tersimpan. Kamu dapat memantau tindak lanjutnya melalui Laporan saya.' }}
        </p>

        <dl>
          <dt>Nomor laporan</dt>
          <dd>{{ receipt.report_no }}</dd>

          <dt v-if="mode === 'anonymous'">Kunci akses rahasia</dt>
          <dd v-if="mode === 'anonymous'" class="secret">{{ receipt.key }}</dd>
        </dl>

        <AppAlert v-if="mode === 'anonymous'">
          Kunci akses hanya ditampilkan sekali. Jangan membagikannya kepada
          orang lain.
        </AppAlert>

        <NuxtLink :to="mode === 'anonymous' ? '/cek-laporan' : '/laporan-saya'">
          {{ mode === 'anonymous' ? 'Cara memeriksa laporan' : 'Lihat Laporan saya' }}
        </NuxtLink>

        <AppButton @click="quickExit"> Selesai </AppButton>
      </section>

      <div v-else-if="loading" role="status">
        <AppLoading /> Memuat pilihan...
      </div>

      <AppErrorState
        v-else-if="error && !references"
        :description="error"
        @retry="loadReferences"
      />

      <template v-else-if="references">
        <!-- Stepper -->
        <nav aria-label="Tahapan bercerita" class="story-stepper">
          <div
            v-for="(item, index) in steps"
            :key="item"
            class="step-item"
            :class="{
              active: step === index + 1,
              completed: step > index + 1,
            }"
            :aria-current="step === index + 1 ? 'step' : undefined"
          >
            <span class="step-number">{{ index + 1 }}</span>
            <small>{{ item }}</small>
          </div>
        </nav>

        <form
          class="wizard-card"
          @submit.prevent="step === 5 ? submit() : nextStep()"
        >
          <div class="step-caption">
            Langkah {{ step }} dari {{ steps.length }}
          </div>

          <!-- LANGKAH 1 -->
          <template v-if="step === 1">
            <h2 ref="stepHeading" tabindex="-1">Untuk siapa kamu bercerita?</h2>

            <p>Pilih yang paling sesuai dengan keadaanmu.</p>

            <div class="choice-list" role="group" aria-label="Tipe pelapor">
              <button
                v-for="item in references.reporter_types"
                :key="item.code"
                type="button"
                class="choice-card"
                :class="{ selected: reporterType === item.code }"
                :aria-pressed="reporterType === item.code"
                @click="reporterType = item.code"
              >
                <span class="choice-icon">
                  <AppIcon :name="reporterIcon(item.code)" :size="24" />
                </span>

                <strong>{{ item.label }}</strong>

                <span class="choice-radio" aria-hidden="true" />
              </button>
            </div>

            <small v-if="fields.reporter_type" class="field-error">
              {{ fields.reporter_type }}
            </small>

            <fieldset class="question-group">
              <legend>Apakah kamu membutuhkan bantuan segera?</legend>

              <label class="radio-option">
                <input
                  v-model="urgent"
                  type="radio"
                  name="urgent"
                  :value="true"
                />
                Ya, membutuhkan bantuan segera
              </label>

              <label class="radio-option">
                <input
                  v-model="urgent"
                  type="radio"
                  name="urgent"
                  :value="false"
                />
                Tidak, saat ini aman
              </label>

              <small v-if="fields.urgent" class="field-error">
                {{ fields.urgent }}
              </small>
            </fieldset>

            <AppAlert v-if="urgent === true">
              Utamakan keselamatanmu. Segera cari tempat aman dan orang dewasa
              yang kamu percaya.
            </AppAlert>
          </template>

          <!-- LANGKAH 2 -->
          <template v-else-if="step === 2">
            <h2 ref="stepHeading" tabindex="-1">Apa yang terjadi?</h2>

            <p>Pilih kategori yang paling sesuai dengan kejadianmu.</p>

            <div
              class="category-grid"
              role="group"
              aria-label="Kategori kejadian"
            >
              <button
                v-for="item in references.categories"
                :key="item.code"
                type="button"
                class="category-card"
                :class="{ selected: category === item.code }"
                :aria-pressed="category === item.code"
                @click="category = item.code"
              >
                <AppIcon name="ShieldCheck" :size="22" />
                <strong>{{ item.label }}</strong>
              </button>
            </div>

            <small v-if="fields.category" class="field-error">
              {{ fields.category }}
            </small>

            <AppSelect
              v-model="location"
              name="location"
              label="Lokasi kejadian (opsional)"
              placeholder="Pilih lokasi kejadian"
              searchable
              :options="[
                { label: 'Belum tahu', value: '' },
                ...references.incident_locations.map((item) => ({
                  label: item.label,
                  value: item.code,
                })),
              ]"
              :error="fields.location"
            />
          </template>

          <!-- LANGKAH 3 -->
          <template v-else-if="step === 3">
            <h2 ref="stepHeading" tabindex="-1">Naru siap mendengarkanmu.</h2>

            <p>
              Ceritakan apa yang kamu ingat. Tidak perlu menggunakan bahasa
              formal.
            </p>

            <AppTextarea
              v-model="narrative"
              name="narrative"
              label="Ceritakan pengalamanmu"
              :rows="8"
              :error="fields.narrative"
              :description="mode === 'anonymous' ? 'Hindari detail pengenal jika ingin tetap tanpa nama.' : 'Ceritakan seperlunya; identitas akunmu terhubung dengan laporan ini.'"
            />

            <small class="character-count">
              {{ narrative.length.toLocaleString("id-ID") }} / 10.000 karakter
            </small>

            <fieldset class="question-group">
              <legend>
                Apakah petugas yang biasa menangani laporan mungkin terlibat
                dalam kejadian ini?
              </legend>

              <label class="radio-option">
                <input
                  v-model="conflict"
                  type="radio"
                  name="conflict"
                  :value="true"
                />
                Ya, atau aku belum yakin
              </label>

              <label class="radio-option">
                <input
                  v-model="conflict"
                  type="radio"
                  name="conflict"
                  :value="false"
                />
                Tidak
              </label>

              <small v-if="fields.conflict" class="field-error">
                {{ fields.conflict }}
              </small>
            </fieldset>
          </template>

          <!-- LANGKAH 4 -->
          <template v-else-if="step === 4">
            <h2 ref="stepHeading" tabindex="-1">Apakah kamu memiliki bukti?</h2>

            <p>
              Kamu tetap boleh mengirim cerita meskipun tidak memiliki bukti.
            </p>

            <div class="evidence-placeholder">
              <AppIcon name="ShieldCheck" :size="32" />
              <strong>Bukti pendukung</strong>
              <small>Fitur unggah bukti belum tersedia.</small>
            </div>

            <AppAlert>
              Simpan bukti di tempat yang aman jika tersedia. Kamu dapat
              melanjutkan tanpa mengunggah bukti.
            </AppAlert>
          </template>

          <!-- LANGKAH 5 -->
          <template v-else-if="step === 5">
            <h2 ref="stepHeading" tabindex="-1">Periksa kembali ceritamu.</h2>

            <p>Pastikan informasi yang kamu sampaikan sudah sesuai.</p>

            <dl class="review-list">
              <div>
                <dt>Mode pelaporan</dt>
                <dd>{{ mode === 'anonymous' ? 'Tanpa nama' : 'Dengan akun' }}</dd>
              </div>

              <div>
                <dt>Tipe pelapor</dt>
                <dd>
                  {{ referenceLabel(references.reporter_types, reporterType) }}
                </dd>
              </div>

              <div>
                <dt>Kategori kejadian</dt>
                <dd>{{ referenceLabel(references.categories, category) }}</dd>
              </div>

              <div>
                <dt>Lokasi kejadian</dt>
                <dd>
                  {{ referenceLabel(references.incident_locations, location) }}
                </dd>
              </div>

              <div>
                <dt>Bantuan segera</dt>
                <dd>{{ urgent ? "Ya" : "Tidak" }}</dd>
              </div>

              <div>
                <dt>Potensi konflik kepentingan</dt>
                <dd>{{ conflict ? "Ya / Belum yakin" : "Tidak" }}</dd>
              </div>

              <div>
                <dt>Bukti pendukung</dt>
                <dd>Tidak ada lampiran</dd>
              </div>
            </dl>

            <div class="review-narrative">
              <strong>Isi ceritamu</strong>
              <p>{{ narrative }}</p>
            </div>

            <label class="radio-option">
              <input
                v-model="confirmed"
                type="checkbox"
                :disabled="sending || uncertain"
              />
              Aku sudah memeriksa ceritaku dan ingin mengirimkannya.
            </label>

            <AppAlert v-if="Object.keys(fields).length">
              Ada informasi yang perlu diperiksa kembali. Gunakan tombol Kembali
              jika perlu memperbaikinya.
            </AppAlert>
          </template>

          <!-- Error -->
          <div v-if="error" ref="submitError" role="alert" tabindex="-1">
            <AppAlert>{{ error }}</AppAlert>
          </div>
          <AppAlert v-if="step === 5 && !service.reporting" role="status">
            Pengiriman laporan belum tersedia. Ceritamu belum tersimpan. Jika kamu membutuhkan bantuan, gunakan Bantuan langsung.
          </AppAlert>

          <!-- Navigation -->
          <div class="wizard-actions">
            <button
              v-if="step > 1"
              type="button"
              class="back-button"
              :disabled="sending || uncertain"
              @click="previousStep"
            >
              Kembali
            </button>

            <span v-else class="step-caption">1 dari 5 langkah</span>

            <AppButton v-if="step < 5" type="submit">
              {{ step === 4 ? "Lanjut tanpa bukti" : "Lanjutkan" }}
            </AppButton>

            <AppButton
              v-else
              type="submit"
              :disabled="
                !service.reporting || !confirmed || sending || uncertain
              "
            >
              {{ sending ? "Mengirim..." : "Kirim cerita" }}
            </AppButton>
          </div>
        </form>
      </template>

      <footer class="anonymous-footer">
        <AppIcon name="ShieldCheck" :size="18" />
        {{ mode === 'anonymous' ? 'Tidak memerlukan akun siswa.' : 'Identitas hanya untuk petugas berwenang.' }}
      </footer>
    </main>

    <LandingHelpDialog ref="help" />
  </div>
</template>

<style scoped>
.anonymous-page {
  min-height: 100vh;
  background: var(--color-paper, #fcf9f3);
  color: #083f42;
}

.anonymous-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px clamp(16px, 5vw, 64px);
  background: white;
  border-bottom: 1px solid #dce9e4;
}

.exit-button,
.back-button {
  border: 1.5px solid #007a76;
  color: #007a76;
  padding: 10px 18px;
  border-radius: 14px;
  font-weight: 800;
}

.anonymous-main {
  width: min(760px, calc(100% - 32px));
  margin: 28px auto 60px;
  display: grid;
  gap: 20px;
}

/* Hero */
.story-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  background: #d3f3e8;
  padding: clamp(22px, 4vw, 36px);
  border-radius: 28px;
}

.story-mode {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #007a76;
  font-size: 13px;
  font-weight: 800;
  margin-bottom: 12px;
}

.story-hero h1 {
  font-size: clamp(26px, 4vw, 38px);
  line-height: 1.2;
  font-weight: 900;
  margin: 0 0 10px;
}

.story-hero p {
  font-size: 15px;
  line-height: 1.65;
  margin: 0;
  color: #396963;
}

.hero-mascot {
  width: 130px;
  flex-shrink: 0;
}

.hero-mascot :deep(img),
.hero-mascot :deep(svg) {
  width: 100%;
  height: auto;
}

.help-link {
  color: #007a76;
  text-decoration: underline;
  font-weight: 800;
}

/* Stepper */
.story-stepper {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
  padding: 8px 0;
}

.step-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: #69857f;
}

.step-number {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #e0ebe5;
  font-weight: 800;
  z-index: 1;
}

.step-item:not(:last-child)::after {
  content: "";
  position: absolute;
  left: calc(50% + 22px);
  right: calc(-50% + 16px);
  top: 17px;
  height: 2px;
  background: #d5e4dc;
}

.step-item.completed::after {
  background: #007a76;
}

.step-item.active .step-number,
.step-item.completed .step-number {
  background: #007a76;
  color: white;
}

.step-item.active {
  color: #007a76;
  font-weight: 800;
}

.step-item small {
  font-size: 12px;
}

/* Wizard */
.wizard-card {
  display: grid;
  gap: 18px;
  padding: clamp(18px, 4vw, 30px);
  background: white;
  border: 1px solid #dce9e4;
  border-radius: 26px;
}

.step-caption {
  font-size: 12px;
  color: #007a76;
  font-weight: 800;
}

.wizard-card h2 {
  margin: 0;
  font-size: clamp(23px, 4vw, 29px);
  font-weight: 900;
  line-height: 1.3;
}

.wizard-card p {
  margin: 0;
  color: #396963;
  line-height: 1.6;
  max-width: none;
}

.choice-list {
  display: grid;
  gap: 10px;
}

.choice-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border: 2px solid transparent;
  border-radius: 20px;
  background: #d3f3e8;
  text-align: left;
  cursor: pointer;
}

.choice-card:nth-child(2) {
  background: #ede2fa;
}

.choice-card:nth-child(3) {
  background: #dfeefc;
}

.choice-card:nth-child(4) {
  background: #fff0da;
}

.choice-card:nth-child(5) {
  background: #eff3ef;
}

.choice-icon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: white;
  color: #007a76;
  flex-shrink: 0;
}

.choice-card strong {
  flex: 1;
  font-size: 15px;
}

.choice-radio {
  width: 20px;
  height: 20px;
  border: 2px solid #8caaa2;
  border-radius: 50%;
  background: white;
  flex-shrink: 0;
}

.choice-card.selected,
.category-card.selected {
  border-color: #007a76;
  background: #d3f3e8;
}

.choice-card.selected .choice-radio {
  border: 6px solid #007a76;
}

.question-group {
  display: grid;
  gap: 10px;
  padding: 0;
  border: none;
  min-width: 0;
}

.question-group legend {
  font-weight: 800;
  margin-bottom: 12px;
}

.radio-option {
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1px solid #dce9e4;
  padding: 12px;
  border-radius: 14px;
  font-size: 14px;
  cursor: pointer;
}

.radio-option input {
  accent-color: #007a76;
  width: 17px;
  height: 17px;
  flex-shrink: 0;
}

/* Category */
.category-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.category-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px;
  min-height: 70px;
  border-radius: 16px;
  border: 2px solid #e1ece6;
  background: #f5faf7;
  color: #083f42;
  text-align: left;
  cursor: pointer;
}

.category-card svg {
  color: #007a76;
  flex-shrink: 0;
}

.category-card strong {
  font-size: 14px;
}

.character-count {
  text-align: right;
  color: #69857f;
  font-size: 12px;
}

/* Evidence */
.evidence-placeholder {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 32px 16px;
  background: #f5faf7;
  color: #007a76;
  border: 2px dashed #b5d2c8;
  border-radius: 20px;
}

.evidence-placeholder small {
  color: #69857f;
}

/* Review */
.review-list {
  display: grid;
  gap: 0;
  margin: 0;
  padding: 16px;
  background: #f0f7f3;
  border-radius: 16px;
}

.review-list > div {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 0;
  border-bottom: 1px solid #dce9e4;
  font-size: 14px;
}

.review-list > div:last-child {
  border-bottom: 0;
}

.review-list dt {
  color: #69857f;
}

.review-list dd {
  margin: 0;
  font-weight: 800;
  text-align: right;
}

.review-narrative {
  background: #f5faf7;
  padding: 18px;
  border-radius: 16px;
}

.review-narrative p {
  margin-top: 10px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.field-error {
  color: #b42318;
  font-size: 13px;
}

.wizard-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 18px;
  border-top: 1px solid #dce9e4;
}

/* Receipt */
.success-icon {
  display: grid;
  place-items: center;
  width: 70px;
  height: 70px;
  background: #d3f3e8;
  color: #007a76;
  border-radius: 50%;
}

.receipt dl {
  display: grid;
  gap: 8px;
  margin: 0;
}

.receipt dt {
  font-weight: 800;
}

.receipt dd {
  margin: 0 0 10px;
  padding: 14px;
  background: #eefaf5;
  border-radius: 12px;
  overflow-wrap: anywhere;
}

.receipt .secret {
  font-family: ui-monospace, monospace;
  user-select: text;
}

.anonymous-footer {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  color: #69857f;
  font-size: 12px;
}

button:focus-visible {
  outline: 2px solid #007a76;
  outline-offset: 4px;
}

@media (max-width: 480px) {
  .anonymous-main {
    margin-top: 16px;
    gap: 14px;
  }

  .hero-mascot {
    width: 75px;
  }

  .story-hero {
    gap: 10px;
    padding: 20px;
  }

  .choice-card {
    gap: 10px;
    padding: 12px;
  }

  .category-card {
    padding: 10px;
  }

  .step-number {
    width: 30px;
    height: 30px;
  }

  .step-item:not(:last-child)::after {
    top: 14px;
  }

  .step-item small {
    font-size: 10px;
  }
}
</style>
