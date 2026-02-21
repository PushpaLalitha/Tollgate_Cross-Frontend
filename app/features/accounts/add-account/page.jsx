'use client';

import { useState, useCallback, useMemo, useRef, useEffect, memo, Suspense } from 'react';
import { MdVisibility, MdVisibilityOff, MdSecurity, MdCheckCircle, MdAdd } from 'react-icons/md';
import { AutoPageHeader, ThemedButton } from '../../../components/ui';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';

const EXCHANGES = [
  { value: 'binance', label: 'Binance' },
  { value: 'deribit', label: 'Deribit' },
  { value: 'bybit', label: 'Bybit' },
  { value: 'hyperliquid', label: 'Hyperliquid' },
  { value: 'raydium', label: 'Raydium' },
  { value: 'asterdex', label: 'Asterdex' },
  { value: 'apex', label: 'Apex' },
];

const ACCOUNT_TYPES = [
  { value: 'standard', label: 'Standard' },
  { value: 'portfolio', label: 'Portfolio Margin' },
];

const Input = memo(({ name, label, type = 'text', placeholder = '', value, error, touched, onChange, onBlur, showToggle, onToggle, ...rest }) => (
  <div className="space-y-2">
    <label htmlFor={name} className="block text-sm font-medium text-zinc-700">
      {label}
    </label>
    <div className="relative">
      <input
        id={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => onBlur(name)}
        className={`w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 text-base transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none themed-input-focus ${error && touched ? 'border-red-300 focus:border-red-500' : 'border-slate-200'
          } ${showToggle ? 'pr-12' : ''}`}
        autoComplete="off"
        {...rest}
      />
      {showToggle && (
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors"
        >
          {type === 'password' ? <MdVisibility className="w-5 h-5" /> : <MdVisibilityOff className="w-5 h-5" />}
        </button>
      )}
    </div>
    {error && touched && (
      <p className="text-sm text-red-600 animate-in fade-in slide-in-from-top-1">
        {error}
      </p>
    )}
  </div>
));

Input.displayName = 'Input';

const Select = memo(({ name, label, options, value, error, touched, onChange, ...rest }) => (
  <div className="space-y-2">
    <label htmlFor={name} className="block text-sm font-medium text-zinc-700">
      {label}
    </label>
    <select
      id={name}
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 text-base transition-all focus:bg-white focus:outline-none cursor-pointer themed-input-focus ${error && touched ? 'border-red-300 focus:border-red-500' : 'border-slate-200'
        } ${!value ? 'text-zinc-400' : 'text-zinc-900'}`}
      {...rest}
    >
      <option value="">Select {label}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
    {error && touched && (
      <p className="text-sm text-red-600 animate-in fade-in slide-in-from-top-1">
        {error}
      </p>
    )}
  </div>
));

Select.displayName = 'Select';

function AddAccountPageContent() {
  const { theme } = useTheme();
  const { showSuccess, showError, showApiError } = useAlert();

  const [formData, setFormData] = useState({
    Trade_Account: '',
    Api_Key: '',
    Secret_Key: '',
    Exchange: '',
    rpcEndPoint: '',
    Account_Type: '',
    vaultAddress: '',
    passphrase: '',
    seed: '',
  });

  const [showSecretKey, setShowSecretKey] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [showSeed, setShowSeed] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [accountType, setAccountType] = useState('');
  const [mainHypeAccount, setMainHypeAccount] = useState('');
  const [accountsData, setAccountsData] = useState([]);

  // Fetch main Hype accounts for subaccount selection
  const fetchAccountsData = useCallback(async () => {
    try {
      const ListData = await api.getAccounts();

      if (ListData) {
        const accounts = ListData.accounts
          .filter(item =>
            item.Exchange === "hyperliquid" &&
            (!item.vaultAddress || item.vaultAddress === "")
          )
          .map(item => item.Trade_Account);
        setAccountsData(accounts);
      } else {
        setAccountsData([]);
      }
    } catch (error) {
      // Optionally, show error to user via alert context
      setAccountsData([]);
    }
  }, []);

  useEffect(() => {
    fetchAccountsData();
  }, []);

  // Reset accountType and mainHypeAccount when Exchange changes
  useEffect(() => {
    setAccountType('');
    setMainHypeAccount('');
    setFormData((prev) => ({
      ...prev,
      Account_Type: '',
      vaultAddress: '',
      passphrase: '',
      seed: '',
    }));
  }, [formData.Exchange]);

  // Validation logic
  const validateField = useCallback(
    (name, value) => {
      const isDex = formData.Exchange === 'jupiter' || formData.Exchange === 'base';
      const isRaydium = formData.Exchange === 'raydium';
      switch (name) {
        case 'Trade_Account':
          if (!value.trim()) return 'Account name is required';
          if (value.length < 3) return 'Must be at least 3 characters';
          if (value.length > 50) return 'Must be less than 50 characters';
          return;
        case 'Exchange':
          if (!value) return 'Please select an exchange';
          return;
        case 'Account_Type':
          if (
            formData.Exchange === 'binance' &&
            !value
          ) return 'Please select account type';
          return;
        case 'accountType':
          if (
            formData.Exchange === 'hyperliquid' &&
            !accountType
          ) return 'Please select Hype Account Type';
          return;
        case 'mainHypeAccount':
          if (
            formData.Exchange === 'hyperliquid' &&
            accountType === 'subaccount' &&
            !mainHypeAccount
          ) return 'Please select Hype Main Account';
          return;
        case 'Api_Key':
          if (
            (['binance', 'deribit', 'bybit', 'apex'].includes(formData.Exchange) ||
              (formData.Exchange === 'hyperliquid' && accountType === 'main')) &&
            !value.trim()
          ) return 'API key is required';
          if (isRaydium && !value.trim()) return 'Private key is required';
          return;
        case 'Secret_Key':
          if (
            (['binance', 'deribit', 'bybit', 'apex'].includes(formData.Exchange) ||
              (formData.Exchange === 'hyperliquid' && accountType === 'main')) &&
            !value.trim()
          ) return 'Secret key is required';
          return;
        case 'passphrase':
          if (formData.Exchange === 'apex' && !value.trim()) return 'Passphrase is required';
          return;
        case 'seed':
          if (formData.Exchange === 'apex' && !value.trim()) return 'Seed is required';
          return;
        case 'vaultAddress':
          if (
            formData.Exchange === 'hyperliquid' &&
            accountType === 'subaccount' &&
            !value.trim()
          ) return 'SubAccount Api Key is required';
          return;
        case 'rpcEndPoint':
          if (isDex && !value.trim()) return 'RPC Endpoint is required';
          return;
        default:
          return;
      }
    },
    [formData, accountType, mainHypeAccount]
  );

  const setField = useCallback((name, value) => {
    setFormData((p) => ({ ...p, [name]: value }));
    setTouched((t) => {
      if (t[name]) {
        const err = validateField(name, value);
        setErrors((e) => ({ ...e, [name]: err }));
      }
      return t;
    });
  }, [validateField]);

  const blurField = useCallback(
    (name) => {
      setTouched((t) => ({ ...t, [name]: true }));
      let value = formData[name];
      if (name === 'accountType') value = accountType;
      if (name === 'mainHypeAccount') value = mainHypeAccount;
      const err = validateField(name, value);
      setErrors((e) => ({ ...e, [name]: err }));
    },
    [formData, validateField, accountType, mainHypeAccount]
  );

  const submitTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (submitTimer.current) {
        clearTimeout(submitTimer.current);
      }
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate all fields
    const allTouched = {
      ...Object.keys(formData).reduce((a, k) => ({ ...a, [k]: true }), {}),
      accountType: true,
      mainHypeAccount: true,
    };
    setTouched(allTouched);

    const newErrs = {};
    Object.entries(formData).forEach(([k, v]) => {
      const err = validateField(k, v);
      if (err) newErrs[k] = err;
    });
    // Validate accountType and mainHypeAccount
    if (formData.Exchange === 'hyperliquid') {
      const errAccountType = validateField('accountType', accountType);
      if (errAccountType) newErrs.accountType = errAccountType;
      if (accountType === 'subaccount') {
        const errMain = validateField('mainHypeAccount', mainHypeAccount);
        if (errMain) newErrs.mainHypeAccount = errMain;
      }
    }
    setErrors(newErrs);

    if (Object.keys(newErrs).length) {
      setErrorMessage('Please fix all validation errors');
      showError('Validation Error', 'Please fix all validation errors before submitting');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    // Prepare payload
    let payload = { ...formData };
    if (formData.Exchange === 'hyperliquid') {
      payload.hypeMainAccount = accountType === 'subaccount' ? mainHypeAccount : null;
      payload.accountType = accountType;
    }

    try {
      const resp = await api.addAccount(payload);
      if (!resp) throw new Error('No response');

      setSuccessMessage('Account added successfully!');
      showSuccess('Success!', 'Trading account has been added successfully.');

      if (submitTimer.current) clearTimeout(submitTimer.current);
      submitTimer.current = setTimeout(() => {
        setFormData({
          Trade_Account: '',
          Api_Key: '',
          Secret_Key: '',
          Exchange: '',
          rpcEndPoint: '',
          Account_Type: '',
          vaultAddress: '',
          passphrase: '',
          seed: '',
        });
        setAccountType('');
        setMainHypeAccount('');
        setTouched({});
        setErrors({});
        setSuccessMessage('');
      }, 2000);
    } catch (err) {
      const msg =
        err.apiError?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to add account. Please try again.';
      setErrorMessage(msg);
      showApiError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const cardStyle = useMemo(
    () => ({
      borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
      boxShadow: `0 20px 50px rgba(${theme.primaryRgb}, 0.05)`,
    }),
    [theme.primaryRgb]
  );

  const headerStyle = useMemo(
    () => ({
      borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
      background: `linear-gradient(to right, rgba(${theme.primaryRgb}, 0.05) 0%, rgba(${theme.primaryRgb}, 0.08) 100%)`,
    }),
    [theme.primaryRgb]
  );

  const isDexExchange = formData.Exchange === 'jupiter' || formData.Exchange === 'base';

  return (
    <div className="space-y-6">
      <AutoPageHeader
        title="Add Trading Account"
        subtitle="Connect a new trading account to your platform"
        icon={MdAdd}
      />

      <div className="min-h-[calc(100vh-200px)] rounded-xl">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="overflow-hidden rounded-3xl border bg-white shadow-2xl" style={cardStyle}>
                <div className="border-b px-6 py-5" style={headerStyle}>
                  <h2 className="text-xl font-semibold text-zinc-800">Account Details</h2>
                  <p className="mt-1 text-sm text-zinc-600">
                    Configure your trading account credentials
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6 p-6">
                  {successMessage && (
                    <div className="rounded-xl bg-green-50 border border-green-200 p-4 animate-in fade-in slide-in-from-top-2">
                      <div className="flex items-center gap-2">
                        <MdCheckCircle className="w-5 h-5 text-green-600" />
                        <p className="text-sm font-medium text-green-800">{successMessage}</p>
                      </div>
                    </div>
                  )}
                  {errorMessage && (
                    <div className="rounded-xl bg-red-50 border border-red-200 p-4 animate-in fade-in slide-in-from-top-2">
                      <p className="text-sm font-medium text-red-800">{errorMessage}</p>
                    </div>
                  )}

                  <Input
                    name="Trade_Account"
                    label="Account Name"
                    value={formData.Trade_Account}
                    error={errors.Trade_Account}
                    touched={touched.Trade_Account}
                    onChange={(v) => setField('Trade_Account', v)}
                    onBlur={blurField}
                    placeholder="Enter account name"
                  />

                  <Select
                    name="Exchange"
                    label="Exchange"
                    options={EXCHANGES}
                    value={formData.Exchange}
                    error={errors.Exchange}
                    touched={touched.Exchange}
                    onChange={(v) => {
                      setField('Exchange', v);
                    }}
                  />

                  {/* Account Type for binance */}
                  {formData.Exchange === 'binance' && (
                    <Select
                      name="Account_Type"
                      label="Account Type"
                      options={ACCOUNT_TYPES}
                      value={formData.Account_Type}
                      error={errors.Account_Type}
                      touched={touched.Account_Type}
                      onChange={(v) => setField('Account_Type', v)}
                    />
                  )}

                  {/* Hype Account Type for hyperliquid */}
                  {formData.Exchange === 'hyperliquid' && (
                    <div>
                      <Select
                        name="accountType"
                        label="Hype Account Type"
                        options={[
                          { value: 'main', label: 'Main Account' },
                          { value: 'subaccount', label: 'Sub Account' },
                        ]}
                        value={accountType}
                        error={errors.accountType}
                        touched={touched.accountType}
                        onChange={(v) => {
                          setAccountType(v);
                          setField('vaultAddress', '');
                          setMainHypeAccount('');
                        }}
                        onBlur={() => blurField('accountType')}
                      />
                    </div>
                  )}

                  {/* Select Hype Main Account for subaccount */}
                  {formData.Exchange === 'hyperliquid' && accountType === 'subaccount' && (
                    <div>
                      <Select
                        name="mainHypeAccount"
                        label="Select Hype Main Account"
                        options={accountsData.map((acc) => ({ value: acc, label: acc }))}
                        value={mainHypeAccount}
                        error={errors.mainHypeAccount}
                        touched={touched.mainHypeAccount}
                        onChange={(v) => setMainHypeAccount(v)}
                        onBlur={() => blurField('mainHypeAccount')}
                      />
                    </div>
                  )}

                  {/* API Key / Private Key */}
                  {(formData.Exchange === 'binance' ||
                    formData.Exchange === 'deribit' ||
                    formData.Exchange === 'bybit' || formData.Exchange === 'asterdex' ||
                    formData.Exchange === 'apex' || formData.Exchange === 'raydium' ||
                    (formData.Exchange === 'hyperliquid' && accountType === 'main')) && (
                      <Input
                        name="Api_Key"
                        label={
                          formData.Exchange === 'raydium'
                            ? 'Private Key'
                            : (accountType === 'subaccount' ? 'Main Account Api Key' : 'API Key')
                        }
                        type={showApiKey ? 'text' : 'password'}
                        value={formData.Api_Key}
                        error={errors.Api_Key}
                        autoComplete="off"
                        touched={touched.Api_Key}
                        onChange={(v) => setField('Api_Key', v)}
                        onBlur={blurField}
                        placeholder={formData.Exchange === 'raydium' ? "Enter base58 private key" : "Enter API key"}
                        showToggle
                        onToggle={() => setShowApiKey(!showApiKey)}
                      />
                    )}

                  {/* Bird_Eye Api Key for jupiter/base */}
                  {(formData.Exchange === 'jupiter' || formData.Exchange === 'base') && (
                    <Input
                      name="Api_Key"
                      label="Bird_Eye Api Key"
                      value={formData.Api_Key}
                      error={errors.Api_Key}
                      touched={touched.Api_Key}
                      onChange={(v) => setField('Api_Key', v)}
                      onBlur={blurField}
                      placeholder="Enter Bird_Eye Key"
                    />
                  )}

                  {/* Secret Key */}
                  {(accountType !== 'subaccount' || formData.Exchange !== 'hyperliquid') && (
                    (formData.Exchange === 'binance' ||
                      formData.Exchange === 'deribit' ||
                      formData.Exchange === 'bybit' || formData.Exchange === 'asterdex' ||
                      formData.Exchange === 'apex' ||
                      (formData.Exchange === 'hyperliquid' && accountType === 'main')) && (
                      <Input
                        name="Secret_Key"
                        label="Secret Key"
                        type={showSecretKey ? 'text' : 'password'}
                        value={formData.Secret_Key}
                        error={errors.Secret_Key}
                        autoComplete="off"
                        touched={touched.Secret_Key}
                        onChange={(v) => setField('Secret_Key', v)}
                        onBlur={blurField}
                        placeholder="Enter secret key"
                        showToggle
                        onToggle={() => setShowSecretKey(!showSecretKey)}
                      />
                    )
                  )}

                  {/* Passphrase for Apex */}
                  {formData.Exchange === 'apex' && (
                    <Input
                      name="passphrase"
                      label="Passphrase"
                      type={showPassphrase ? 'text' : 'password'}
                      value={formData.passphrase}
                      error={errors.passphrase}
                      autoComplete="off"
                      touched={touched.passphrase}
                      onChange={(v) => setField('passphrase', v)}
                      onBlur={blurField}
                      placeholder="Enter passphrase"
                      showToggle
                      onToggle={() => setShowPassphrase(!showPassphrase)}
                    />
                  )}

                  {/* Seed for Apex */}
                  {formData.Exchange === 'apex' && (
                    <Input
                      name="seed"
                      label="Seed"
                      type={showSeed ? 'text' : 'password'}
                      value={formData.seed}
                      error={errors.seed}
                      autoComplete="off"
                      touched={touched.seed}
                      onChange={(v) => setField('seed', v)}
                      onBlur={blurField}
                      placeholder="Enter seed"
                      showToggle
                      onToggle={() => setShowSeed(!showSeed)}
                    />
                  )}

                  {/* SubAccount Api Key (vaultAddress) */}
                  {formData.Exchange === 'hyperliquid' && accountType === 'subaccount' && (
                    <Input
                      name="vaultAddress"
                      label="SubAccount Api Key"
                      value={formData.vaultAddress}
                      error={errors.vaultAddress}
                      touched={touched.vaultAddress}
                      onChange={(v) => setField('vaultAddress', v)}
                      onBlur={blurField}
                      placeholder="Enter SubAccount Api Key"
                    />
                  )}

                  {/* RPC Endpoint for jupiter/base */}
                  {isDexExchange && (
                    <Input
                      name="rpcEndPoint"
                      label="RPC Endpoint"
                      value={formData.rpcEndPoint}
                      error={errors.rpcEndPoint}
                      touched={touched.rpcEndPoint}
                      onChange={(v) => setField('rpcEndPoint', v)}
                      onBlur={blurField}
                      placeholder="Enter RPC endpoint URL"
                    />
                  )}

                  <div className="flex flex-col gap-3 pt-6 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      className="h-12 px-8 rounded-xl border-2 border-slate-200 bg-white text-base font-medium text-zinc-700 transition-all hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 sm:w-auto"
                      onClick={() => {
                        setFormData({
                          Trade_Account: '',
                          Api_Key: '',
                          Secret_Key: '',
                          Exchange: '',
                          rpcEndPoint: '',
                          Account_Type: '',
                          vaultAddress: '',
                          passphrase: '',
                          seed: '',
                        });
                        setAccountType('');
                        setMainHypeAccount('');
                        setTouched({});
                        setErrors({});
                        setSuccessMessage('');
                        setErrorMessage('');
                      }}
                      disabled={isSubmitting}
                    >
                      Cancel
                    </button>
                    <ThemedButton
                      type="submit"
                      disabled={isSubmitting}
                      className="sm:min-w-[200px]"
                    >
                      {isSubmitting ? (
                        <span className="flex items-center justify-center gap-2">
                          <div className="w-5 h-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                          Adding Account...
                        </span>
                      ) : (
                        'Add Account'
                      )}
                    </ThemedButton>
                  </div>
                </form>
              </div>
            </div>

            <div className="space-y-4">
              <div
                className="overflow-hidden rounded-2xl border p-5 shadow-lg"
                style={{
                  borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
                  background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.08) 0%, rgba(${theme.primaryRgb}, 0.12) 100%)`,
                }}
              >
                <div className="mb-3 inline-flex rounded-xl bg-white/80 p-2.5">
                  <MdSecurity className="w-6 h-6" style={{ color: theme.primary }} />
                </div>
                <h3 className="mb-2 text-base font-semibold text-zinc-800">Secure Storage</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Your API credentials are encrypted and stored securely using bank-level security protocols.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Best Practices
                </h3>
                <ul className="space-y-2 text-sm text-zinc-600">
                  <li className="flex gap-2">
                    <MdCheckCircle className="w-5 h-5 shrink-0" style={{ color: theme.primary }} />
                    <span>Enable 2FA on your exchange account</span>
                  </li>
                  <li className="flex gap-2">
                    <MdCheckCircle className="w-5 h-5 shrink-0" style={{ color: theme.primary }} />
                    <span>Use API keys with trading-only permissions</span>
                  </li>
                  <li className="flex gap-2">
                    <MdCheckCircle className="w-5 h-5 shrink-0" style={{ color: theme.primary }} />
                    <span>Restrict API access by IP address</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


export default function AddAccountPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 border-t-blue-600 mb-4" />
          <p className="text-sm text-zinc-600">Loading...</p>
        </div>
      </div>
    }>
      <AddAccountPageContent />
    </Suspense>
  );
}