<script setup lang="ts">
import bg from '~/assets/images/login-bg.webp';
import type { CSSProperties } from 'vue';
import { useLocalStorage } from '@vueuse/core';
import type { User, UserLoggedCacheItem } from '@admv-station/shared-types';
import { $request } from '~/composables/useRequest';
import { useAppSettings } from '~/composables/useAppSettings';
import { AvForm, AvFormItem, type FormRules } from '~/utils/av/form';

type AccountSuggestion = UserLoggedCacheItem & { account: string };

const ACCOUNT_CACHE_KEY = '__logged_account_cache';

definePageMeta({
  layout: 'login',
  colorMode: 'light',
});

useHead({
  title: '登录 · ADMV STATION',
  script: [
    {
      src: '/script/jsencrypt.min.js',
      async: true,
    },
  ],
});

const formRef = useTemplateRef('formRef');

const form = reactive({
  username: '',
  password: '',
});

const config = useRuntimeConfig();
const rememberMe = ref(false);
const autoLogin = ref(false);

// 记住密码 / 自动登录的开关保存在主进程 app-config 中，不再走 localStorage
const rememberMeSetting = useAppSettings('login.rememberMe');
const autoLoginSetting = useAppSettings('login.autoLogin');
const savedRememberMe = rememberMeSetting.value;
const savedAutoLogin = autoLoginSetting.value;

// useAppSettings 的初始值是异步从主进程读回来的，等两个开关都读完再恢复/提交，
// 避免用默认值覆盖主进程配置，也避免还没读到配置就判断自动登录
const loginSettingsReady = new Promise<void>((resolve) => {
  if (!rememberMeSetting.loading.value && !autoLoginSetting.loading.value) {
    resolve();
    return;
  }

  const stop = watch(
    [rememberMeSetting.loading, autoLoginSetting.loading],
    ([rememberLoading, autoLoading]) => {
      if (rememberLoading || autoLoading) return;
      stop();
      resolve();
    },
  );
});

const showPassword = ref(false);
const loading = ref(false);

const userAccountCache = useLocalStorage<Record<string, UserLoggedCacheItem>>(
  ACCOUNT_CACHE_KEY,
  {},
  // 登录成功后主进程会销毁登录窗，必须同步落盘，不能等异步 watcher 刷新
  { flush: 'sync' },
);

// 默认值会直接回填上次登录的账号；此时聚焦输入框应看到全部历史账号，
// 而不是被这个完整账号当作关键词过滤到只剩它自己。
const isAccountEdited = ref(false);

const accountSuggestions = computed<AccountSuggestion[]>(() =>
  Object.values(userAccountCache.value)
    .filter(
      (item): item is AccountSuggestion =>
        typeof item.account === 'string' && item.account.length > 0,
    )
    .sort((a, b) => (b.lastLoginDate || 0) - (a.lastLoginDate || 0)),
);

const accountPopperStyle = {
  // 弹层被 Teleport 到 body，拿不到 .login-page 上的 CSS 变量，必须在弹层上重新声明
  '--login-ink': '#33241d',
  '--login-muted': '#7c6a58',
  '--login-line': '#9a8873',
  '--login-accent': '#deb014',
  '--login-focus': '#8f5f00',
  '--ui-bg-elevated': '#fffdf7',
  '--ui-bg-accented': 'rgba(222, 176, 20, 0.12)',
  '--ui-border': '#9a8873',
  '--ui-text': '#33241d',
  '--ui-text-toned': '#7c6a58',
  '--ui-text-muted': '#7c6a58',
  '--ui-text-dimmed': '#9a8873',
  '--ui-text-highlighted': '#33241d',
  '--ui-primary': '#deb014',
  padding: '5px',
  borderColor: '#9a8873',
  borderRadius: '10px',
  boxShadow: '0 16px 40px rgba(51, 36, 29, 0.16), 0 2px 8px rgba(51, 36, 29, 0.08)',
} as CSSProperties;

const rules: FormRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' },
  ],
};

// 自动登录必须建立在记住密码之上；取消记住密码时一并关掉
watch(autoLogin, (enabled) => {
  if (enabled) rememberMe.value = true;
});

watch(rememberMe, (enabled) => {
  if (!enabled) autoLogin.value = false;
});

const inputUi = {
  base: [
    'h-11 rounded-[10px] bg-white text-[15px] text-[var(--login-ink)]',
    'ring-1 ring-inset ring-[var(--login-line)]',
    'focus-visible:outline-none',
  ].join(' '),
  leadingIcon: 'size-[18px] text-[var(--login-muted)]',
};

// 密码框右侧有 32px 的显示按钮，主题默认的 pe-10 不够，文字会钻到按钮下面
const passwordInputUi = {
  ...inputUi,
  base: `${inputUi.base} pe-[52px]`,
};

const submitUi = {
  base: [
    'h-11 rounded-[10px] px-4 text-[15px] font-medium justify-center',
    'bg-[var(--login-accent)] text-[var(--login-ink)] ring-1 ring-inset ring-[var(--login-ink)]',
    'hover:bg-[var(--login-accent-hover)] active:bg-[var(--login-accent-hover)]',
    'disabled:bg-[var(--login-accent)]',
  ].join(' '),
  trailingIcon: 'size-[18px]',
};

const eyeUi = {
  base: [
    'rounded-full p-2 text-[var(--login-muted)]',
    'hover:bg-[rgba(51,36,29,0.06)] hover:text-[var(--login-ink)]',
  ].join(' '),
};

const checkboxUi = {
  root: 'items-center',
  base: 'size-[18px] rounded-[5px] ring-[var(--login-line)]',
  indicator: 'bg-[var(--login-accent)] text-[var(--login-ink)]',
  icon: 'size-3',
  label: 'text-[14px] font-normal text-[var(--login-ink)]',
};

function encryptPassword(pwd: string) {
  const encryptor = new JSEncrypt();
  encryptor.setPublicKey(config.public.rsaKey); // 设置公钥
  return encryptor.encrypt(pwd); // 对需要加密的数据进行加密
}

function formatLastLogin(timestamp: number) {
  if (typeof timestamp !== 'number' || !Number.isFinite(timestamp)) return '未知时间';

  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '未知时间';

  const now = new Date();
  const sameDate = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const time = date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  if (sameDate(date, now)) return `今天 ${time}`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDate(date, yesterday)) return `昨天 ${time}`;

  if (date.getFullYear() === now.getFullYear()) {
    return `${date.getMonth() + 1}月${date.getDate()}日`;
  }

  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

function accountInitial(account: string) {
  return Array.from(account.trim())[0]?.toUpperCase() || '?';
}

function fetchAccountSuggestions(query: string, callback: (data: AccountSuggestion[]) => void) {
  const keyword = isAccountEdited.value ? query.trim().toLowerCase() : '';
  callback(
    accountSuggestions.value.filter(
      (item) => !keyword || item.account.toLowerCase().includes(keyword),
    ),
  );
}

function onAccountInput() {
  isAccountEdited.value = true;

  // 手动改用户名时，不要把上一个账号的密码一起带过去（选择账号时 selectAccount 会重新填）
  if (form.password) form.password = '';
  if (rememberMe.value) rememberMe.value = false;
  if (autoLogin.value) autoLogin.value = false;
}

function onAccountClear() {
  isAccountEdited.value = false;
  form.password = '';
  rememberMe.value = false;
  autoLogin.value = false;
}

function selectAccount(item: Record<string, any>) {
  const account = typeof item.account === 'string' ? item.account : '';
  if (!account) return;

  const password = typeof item.password === 'string' ? item.password : '';
  form.username = account;
  form.password = password;
  rememberMe.value = Boolean(password);
  isAccountEdited.value = false;

  // 没有记住密码时，选完账号直接把焦点送到密码框，少按一次 Tab
  if (!password) {
    nextTick(() => document.getElementById('login-password')?.focus());
  }
}

function rememberAccount() {
  const entry: UserLoggedCacheItem = {
    account: form.username,
    lastLoginDate: Date.now(),
  };

  if (rememberMe.value) entry.password = form.password;

  // 自动登录只在登录成功后保存，避免勾选后未登录也影响下次启动
  savedRememberMe.value = rememberMe.value;
  savedAutoLogin.value = rememberMe.value && autoLogin.value;

  userAccountCache.value = {
    ...userAccountCache.value,
    [form.username]: entry,
  };
}

onMounted(async () => {
  const latest = accountSuggestions.value[0];
  if (latest) form.username = latest.account;

  await loginSettingsReady;

  rememberMe.value = savedRememberMe.value === true;
  autoLogin.value = rememberMe.value && savedAutoLogin.value === true;

  if (!latest?.password || !rememberMe.value) return;

  form.password = latest.password;
  if (autoLogin.value) {
    void nextTick(() => submit());
  }
});

async function submit() {
  await loginSettingsReady;

  const valid = await formRef.value?.validate().catch(() => false);

  if (valid) {
    try {
      loading.value = true;

      const { token, user } = await $request<{ token: string; user: User }>(
        '/auth/login-by-username-password',
        {
          method: 'POST',
          headers: {
            'X-CLIENT-UID': await window.electronAPI.invoke('app:get-client-id'),
          },
          body: {
            username: form.username,
            password: encryptPassword(form.password),
          },
        },
      );

      // 只有登录成功才记住账号，失败的重试不会污染候选列表
      rememberAccount();
      // 等 useAppSettings 的 watcher 把开关写回主进程后，再发 user:login；
      // 主进程收到 user:login 后会销毁登录窗
      await nextTick();

      if (import.meta.dev) {
        await $fetch(`/set-token?token=${token}`);
      }

      window.electronAPI.send('user:login', token, user);
    } catch (e) {
      // console.log({ ...e })
    } finally {
      loading.value = false;
    }
  }
}

function togglePassword() {
  showPassword.value = !showPassword.value;
}
</script>

<template>
  <div
    class="w-full h-full flex justify-end px-1.5 py-1.5 login-page drag bg-cover bg-center"
    :style="{ 'background-image': `url(${bg})` }"
  >
    <main
      class="relative no-drag login-panel flex h-full w-95 min-w-0 flex-col rounded-xl border border-white/60 bg-linear-to-br from-[rgba(255,253,247,0.84)] to-[rgba(253,251,240,0.68)] px-7.5 pt-10 pb-4 shadow-[0_24px_56px_rgba(7,20,48,0.32),0_2px_8px_rgba(7,20,48,0.18),inset_0_1px_0_rgba(255,255,255,0.72)] backdrop-blur-[28px] backdrop-saturate-140"
    >
      <div class="login-brand">
        <span class="login-brand__mark" aria-hidden="true">A</span>
        <span class="login-brand__name">ADMV STATION</span>
      </div>

      <div class="login-copy">
        <h1>登录</h1>
      </div>

      <AvForm
        ref="formRef"
        class="login-form no-drag"
        :model="form"
        :rules="rules"
        label-position="top"
        hide-required-asterisk
        @submit.prevent="submit"
      >
        <AvFormItem label="用户名" prop="username" for="login-username">
          <AvAutocomplete
            id="login-username"
            v-model="form.username"
            class="login-username"
            name="username"
            autocomplete="username"
            size="lg"
            icon="solar:user-rounded-outline"
            :ui="inputUi"
            :fetch-suggestions="fetchAccountSuggestions"
            value-key="account"
            clearable
            submit-on-enter
            fit-input-width
            popper-class="login-account-popper"
            :popper-style="accountPopperStyle"
            @input="onAccountInput"
            @clear="onAccountClear"
            @select="selectAccount"
          >
            <template #default="{ item }">
              <span class="login-account-option">
                <span class="login-account-option__initial" aria-hidden="true">
                  {{ accountInitial(item.account) }}
                </span>

                <span class="login-account-option__body">
                  <span class="login-account-option__name">{{ item.account }}</span>
                  <span class="login-account-option__meta">
                    上次登录 {{ formatLastLogin(item.lastLoginDate) }}
                  </span>
                </span>

                <span v-if="item.password" class="login-account-option__saved"> 已记住密码 </span>
              </span>
            </template>
          </AvAutocomplete>
        </AvFormItem>

        <AvFormItem label="密码" prop="password" for="login-password">
          <UInput
            id="login-password"
            v-model="form.password"
            :type="showPassword ? 'text' : 'password'"
            name="password"
            autocomplete="current-password"
            size="lg"
            icon="solar:lock-password-outline"
            class="w-full"
            :ui="passwordInputUi"
          >
            <template #trailing>
              <UButton
                class="login-eye"
                type="button"
                variant="ghost"
                color="neutral"
                size="sm"
                :icon="showPassword ? 'solar:eye-closed-outline' : 'solar:eye-outline'"
                :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                :ui="eyeUi"
                @click="togglePassword"
              />
            </template>
          </UInput>
        </AvFormItem>

        <div class="login-options">
          <UCheckbox v-model="rememberMe" label="记住密码" :ui="checkboxUi" />
          <UCheckbox
            v-model="autoLogin"
            label="自动登录"
            :disabled="!rememberMe"
            :ui="checkboxUi"
          />
        </div>

        <UButton
          class="login-submit"
          type="submit"
          label="登录"
          trailing-icon="solar:arrow-right-outline"
          :ui="submitUi"
          :loading="loading"
        />
      </AvForm>
    </main>

    <!-- 表单已经占满 480 高的窗口，更新入口用固定定位钉在右下角，不参与 flex 布局 -->
    <div class="login-updater-slot no-drag">
      <AvUpdater />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.login-page {
  --login-cream: #fdfbf0;
  --login-ink: #33241d;
  --login-muted: #7c6a58;
  --login-line: #9a8873;
  --login-accent: #deb014;
  --login-accent-hover: #c69c15;
  --login-focus: #8f5f00;
  --login-danger: #b42318;
  --login-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --login-ease-enter: cubic-bezier(0.22, 1, 0.36, 1);

  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--login-cream);
  color: var(--login-ink);

  ::selection {
    background: rgba(222, 176, 20, 0.32);
    color: var(--login-ink);
  }
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  animation: login-rise 520ms var(--login-ease-enter) 80ms backwards;

  &__mark {
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    border-radius: 6px;
    background: var(--login-accent);
    box-shadow: inset 0 0 0 1px rgba(51, 36, 29, 0.85);
    font-family: 'Orbitron';
    font-size: 11px;
    line-height: 1;
    color: var(--login-ink);
  }

  &__name {
    font-family: 'Orbitron';
    font-size: 13px;
    font-weight: 400;
    letter-spacing: 0.18em;
    line-height: 1;
    color: var(--login-ink);
  }
}

.login-copy {
  margin-top: 28px;
  animation: login-rise 520ms var(--login-ease-enter) 140ms backwards;

  h1 {
    margin: 0;
    font-size: 26px;
    font-weight: 500;
    letter-spacing: -0.01em;
    line-height: 36px;
    color: var(--login-ink);
  }
}

.login-form {
  margin-top: 24px;
  animation: login-rise 520ms var(--login-ease-enter) 200ms backwards;

  :deep(.av-form-item__label) {
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    color: var(--login-muted);
  }

  :deep(.av-form-item__content) {
    min-height: 44px;
    line-height: normal;
  }

  :deep(input) {
    caret-color: var(--login-ink);
    transition:
      box-shadow 140ms var(--login-ease),
      border-color 140ms var(--login-ease);
  }

  :deep(input:focus-visible) {
    outline: 2px solid var(--login-focus);
    outline-offset: 2px;
  }

  :deep(input:-webkit-autofill) {
    -webkit-box-shadow: 0 0 0 1000px #fff inset;
    -webkit-text-fill-color: var(--login-ink);
  }

  :deep(.av-form-item.is-error input) {
    box-shadow: 0 0 0 1px var(--login-danger) inset;
  }

  :deep(.av-form-item.is-error input:focus-visible) {
    outline-color: var(--login-danger);
  }

  // 错误文案是绝对定位在输入框下方的，默认 18px 的行间距容不下它
  :deep(.av-form-item.is-error) {
    margin-bottom: 30px;
  }

  :deep(.av-form-item__error) {
    padding-top: 3px;
    font-size: 13px;
    line-height: 1.2;
    color: var(--login-danger);
  }

  :deep(.av-autocomplete__clear) {
    color: var(--login-muted);
    transition:
      color 120ms var(--login-ease),
      background-color 120ms var(--login-ease);

    &:hover {
      color: var(--login-ink);
      background: rgba(51, 36, 29, 0.06);
    }

    &:focus-visible {
      outline: 2px solid var(--login-focus);
      outline-offset: 2px;
    }
  }
}

.login-account-option {
  display: flex;
  gap: 10px;
  align-items: center;
  width: 100%;
  min-width: 0;
}

.login-account-option__initial {
  display: grid;
  flex: none;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: rgba(222, 176, 20, 0.16);
  box-shadow: inset 0 0 0 1px rgba(51, 36, 29, 0.18);
  color: var(--login-ink);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
}

.login-account-option__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.login-account-option__name {
  overflow: hidden;
  color: var(--login-ink);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.login-account-option__meta {
  overflow: hidden;
  color: var(--login-muted);
  font-size: 11px;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.login-account-option__saved {
  flex: none;
  padding: 3px 6px;
  border-radius: 4px;
  background: rgba(222, 176, 20, 0.12);
  color: #6d5a47;
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
}

// 弹层被 Teleport 到 body，必须在全局作用域限制高度，保证登录窗内不超出可视区域
:global(.login-account-popper) {
  font-family: inherit;
}

:global(.login-account-popper .av-scrollbar.av-autocomplete__scroll .av-scrollbar__wrap) {
  max-height: 180px;
}

.login-eye {
  transition:
    background-color 150ms var(--login-ease),
    color 150ms var(--login-ease);

  &:focus-visible {
    outline: 2px solid var(--login-focus);
    outline-offset: 2px;
  }
}

.login-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 36px;

  :deep([role='checkbox']:focus-visible) {
    outline: 2px solid var(--login-focus);
    outline-offset: 2px;
  }
}

.login-submit {
  width: 100%;
  margin-top: 16px;
  transition:
    transform 150ms var(--login-ease),
    background-color 150ms var(--login-ease),
    box-shadow 150ms var(--login-ease);

  :deep([data-slot='trailingIcon']) {
    transition: transform 150ms var(--login-ease);
  }

  &:hover {
    transform: translateY(-1px);

    :deep([data-slot='trailingIcon']) {
      transform: translateX(3px);
    }
  }

  &:active {
    transform: translateY(1px) scale(0.99);
  }

  &:focus-visible {
    outline: 2px solid var(--login-focus);
    outline-offset: 2px;
  }
}

// 与面板内边距（30px）对齐；面板本身距窗口右/下各 6px（根节点 px-1.5 py-1.5），所以右偏移要加上 6px。
// 面板自身向上展开，不会顶到窗口外。
// 用 fixed 而不是「给 .login-page 加 position: relative」：布局顶栏（设置/最小化/关闭）是
// 绝对定位、z-index auto，页面一旦变成定位元素就会盖住它，窗口控件直接消失。
.login-updater-slot {
  position: fixed;
  right: 36px;
  bottom: 12px;
  z-index: 10;
}

@keyframes login-rise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .login-brand,
  .login-copy,
  .login-form,
  .login-options,
  .login-submit {
    animation: none;
  }

  .login-submit,
  .login-eye,
  .login-form :deep(input) {
    transition: none;
  }

  .login-submit:hover,
  .login-submit:active {
    transform: none;
  }

  .login-submit:hover :deep([data-slot='trailingIcon']) {
    transform: none;
  }

  .login-submit :deep([data-slot='trailingIcon']) {
    transition: none;
  }
}
</style>
