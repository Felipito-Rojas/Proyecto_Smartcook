/**
 * =========================================================================
 * SMARTCOOKIA 2.0 - MÓDULO DE AUTENTICACIÓN Y CUENTA DE USUARIO
 * Login funcional con validaciones en tiempo real, verificación de sesión
 * con el servidor, toggle de contraseña, indicador de fuerza e interacciones.
 * =========================================================================
 */

const AuthModule = {
  currentUser: null,
  token: localStorage.getItem('smartcook_token') || null,
  _mode: 'login', // 'login' | 'register'

  init() {
    this.bindEvents();
    this.checkSession();
  },

  bindEvents() {
    const modal = document.getElementById('auth-modal');
    const btnOpen = document.getElementById('btn-open-auth');
    const btnClose = document.getElementById('btn-close-auth');
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const authForm = document.getElementById('auth-form');
    const btnQuickDemo = document.getElementById('btn-quick-demo-login');
    const btnLogout = document.getElementById('btn-logout');

    const btnGuest = document.getElementById('btn-guest-login');
    const btnOpenRegister = document.getElementById('btn-open-register');

    // Botón Entrar como Invitado
    if (btnGuest) {
      btnGuest.addEventListener('click', () => {
        this.loginAsGuest();
      });
    }

    // Abrir modal o redirigir a login.html si no hay modal
    if (btnOpen) {
      btnOpen.addEventListener('click', () => {
        if (modal) {
          modal.classList.add('open');
          setTimeout(() => {
            const first = document.getElementById('auth-username');
            if (first) first.focus();
          }, 200);
        } else {
          window.location.href = 'login.html';
        }
      });
    }

    if (btnOpenRegister) {
      btnOpenRegister.addEventListener('click', () => {
        if (modal && tabRegister) {
          modal.classList.add('open');
          tabRegister.click();
          setTimeout(() => {
            const first = document.getElementById('auth-username');
            if (first) first.focus();
          }, 200);
        } else {
          window.location.href = 'login.html?mode=register';
        }
      });
    }

    // Cerrar modal
    if (btnClose && modal) {
      btnClose.addEventListener('click', () => {
        modal.classList.remove('open');
        this._clearValidations();
      });
    }

    // Cerrar al hacer click fuera
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('open');
          this._clearValidations();
        }
      });
    }

    // Cerrar con Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal && modal.classList.contains('open')) {
        modal.classList.remove('open');
        this._clearValidations();
      }
    });

    // Tabs Login / Registrar
    if (tabLogin && tabRegister) {
      tabLogin.addEventListener('click', () => {
        this._mode = 'login';
        tabLogin.classList.add('active');
        tabRegister.classList.remove('active');
        this._setFormMode('login');
      });

      tabRegister.addEventListener('click', () => {
        this._mode = 'register';
        tabRegister.classList.add('active');
        tabLogin.classList.remove('active');
        this._setFormMode('register');
      });
    }

    // Toggle de visibilidad de contraseña
    document.querySelectorAll('.btn-toggle-password').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const input = document.getElementById(targetId);
        if (input) {
          const isPassword = input.type === 'password';
          input.type = isPassword ? 'text' : 'password';
          btn.textContent = isPassword ? '🙈' : '👁️';
        }
      });
    });

    // Validaciones en tiempo real
    const userInput = document.getElementById('auth-username');
    const passInput = document.getElementById('auth-password');
    const emailInput = document.getElementById('auth-email');
    const confirmInput = document.getElementById('auth-password-confirm');

    if (userInput) {
      userInput.addEventListener('input', () => this._validateUsername());
    }
    if (passInput) {
      passInput.addEventListener('input', () => {
        this._validatePassword();
        this._updatePasswordStrength();
        if (this._mode === 'register' && confirmInput) this._validateConfirmPassword();
      });
    }
    if (emailInput) {
      emailInput.addEventListener('input', () => this._validateEmail());
    }
    if (confirmInput) {
      confirmInput.addEventListener('input', () => this._validateConfirmPassword());
    }

    // Envío del formulario
    if (authForm) {
      authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = (document.getElementById('auth-username')?.value || '').trim();
        const email = (document.getElementById('auth-email')?.value || '').trim();
        const password = passInput ? passInput.value : '';
        const confirmPwd = confirmInput ? confirmInput.value : '';

        // Validar todos los campos
        const isValid = this._validateAll(username, email, password, confirmPwd);
        if (!isValid) {
          this._shakeForm();
          return;
        }

        if (this._mode === 'register') {
          await this.register(username, email, password);
        } else {
          await this.login(username, password);
        }
      });
    }

    // Acceso rápido demo
    if (btnQuickDemo) {
      btnQuickDemo.addEventListener('click', async () => {
        const userInput = document.getElementById('auth-username');
        const passInput = document.getElementById('auth-password');
        if (userInput) userInput.value = 'chef_demo';
        if (passInput) passInput.value = 'cook1234';
        this._clearValidations();
        await this.login('chef_demo', 'cook1234');
      });
    }

    // Logout
    if (btnLogout) {
      btnLogout.addEventListener('click', () => {
        this.logout();
      });
    }
  },

  // =========================================================================
  // MODOS DEL FORMULARIO
  // =========================================================================

  _setFormMode(mode) {
    const groupEmail = document.getElementById('group-email');
    const groupConfirm = document.getElementById('group-password-confirm');
    const submitBtn = document.getElementById('btn-auth-submit');
    const strengthWrapper = document.getElementById('password-strength-wrapper');

    if (mode === 'register') {
      if (groupEmail) groupEmail.style.display = 'block';
      if (groupConfirm) groupConfirm.style.display = 'block';
      if (submitBtn) {
        const label = submitBtn.querySelector('.btn-label');
        if (label) label.textContent = 'Crear Cuenta y Entrar';
      }
      if (strengthWrapper) strengthWrapper.style.display = 'block';
    } else {
      if (groupEmail) groupEmail.style.display = 'none';
      if (groupConfirm) groupConfirm.style.display = 'none';
      if (submitBtn) {
        const label = submitBtn.querySelector('.btn-label');
        if (label) label.textContent = 'Entrar a mi Cocina';
      }
      if (strengthWrapper) strengthWrapper.style.display = 'none';
    }
    this._clearValidations();
  },

  // =========================================================================
  // VALIDACIONES EN TIEMPO REAL
  // =========================================================================

  _validateUsername() {
    const input = document.getElementById('auth-username');
    const msg = document.getElementById('validation-username');
    if (!input || !msg) return true;

    const val = input.value.trim();
    if (val.length === 0) {
      this._setFieldState(input, msg, '', '');
      return false;
    }
    if (val.length < 3) {
      this._setFieldState(input, msg, 'Mínimo 3 caracteres', 'error');
      return false;
    }
    if (/\s/.test(val)) {
      this._setFieldState(input, msg, 'No puede contener espacios', 'error');
      return false;
    }
    this._setFieldState(input, msg, '✓ Nombre válido', 'success');
    return true;
  },

  _validatePassword() {
    const input = document.getElementById('auth-password');
    const msg = document.getElementById('validation-password');
    if (!input || !msg) return true;

    const val = input.value;
    if (val.length === 0) {
      this._setFieldState(input, msg, '', '');
      return false;
    }
    if (val.length < 4) {
      this._setFieldState(input, msg, 'Mínimo 4 caracteres', 'error');
      return false;
    }
    this._setFieldState(input, msg, '✓ Contraseña válida', 'success');
    return true;
  },

  _validateEmail() {
    if (this._mode !== 'register') return true;
    const input = document.getElementById('auth-email');
    const msg = document.getElementById('validation-email');
    if (!input || !msg) return true;

    const val = input.value.trim();
    if (val.length === 0) {
      this._setFieldState(input, msg, '', '');
      return true; // Email es opcional
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(val)) {
      this._setFieldState(input, msg, 'Formato de correo no válido', 'error');
      return false;
    }
    this._setFieldState(input, msg, '✓ Correo válido', 'success');
    return true;
  },

  _validateConfirmPassword() {
    if (this._mode !== 'register') return true;
    const passInput = document.getElementById('auth-password');
    const confirmInput = document.getElementById('auth-password-confirm');
    const msg = document.getElementById('validation-password-confirm');
    if (!confirmInput || !msg) return true;

    const pwd = passInput ? passInput.value : '';
    const confirm = confirmInput.value;

    if (confirm.length === 0) {
      this._setFieldState(confirmInput, msg, '', '');
      return false;
    }
    if (pwd !== confirm) {
      this._setFieldState(confirmInput, msg, 'Las contraseñas no coinciden', 'error');
      return false;
    }
    this._setFieldState(confirmInput, msg, '✓ Las contraseñas coinciden', 'success');
    return true;
  },

  _validateAll(username, email, password, confirmPwd) {
    let valid = true;

    if (!this._validateUsername()) {
      valid = false;
      if (username.length === 0) {
        const input = document.getElementById('auth-username');
        const msg = document.getElementById('validation-username');
        if (input && msg) this._setFieldState(input, msg, 'El nombre de usuario es requerido', 'error');
      }
    }
    if (!this._validatePassword()) {
      valid = false;
      if (password.length === 0) {
        const input = document.getElementById('auth-password');
        const msg = document.getElementById('validation-password');
        if (input && msg) this._setFieldState(input, msg, 'La contraseña es requerida', 'error');
      }
    }
    if (this._mode === 'register') {
      if (!this._validateEmail()) valid = false;
      if (!this._validateConfirmPassword()) {
        valid = false;
        if (confirmPwd.length === 0) {
          const input = document.getElementById('auth-password-confirm');
          const msg = document.getElementById('validation-password-confirm');
          if (input && msg) this._setFieldState(input, msg, 'Debes confirmar tu contraseña', 'error');
        }
      }
    }
    return valid;
  },

  _setFieldState(input, msgEl, message, type) {
    input.classList.remove('input-error', 'input-success');
    msgEl.classList.remove('error', 'success');
    msgEl.textContent = message;
    if (type === 'error') {
      input.classList.add('input-error');
      msgEl.classList.add('error');
    } else if (type === 'success') {
      input.classList.add('input-success');
      msgEl.classList.add('success');
    }
  },

  _clearValidations() {
    document.querySelectorAll('.field-validation-msg').forEach(el => {
      el.textContent = '';
      el.classList.remove('error', 'success');
    });
    document.querySelectorAll('.form-input-control').forEach(el => {
      el.classList.remove('input-error', 'input-success');
    });
    // Reset strength bar
    const fill = document.getElementById('strength-fill');
    const label = document.getElementById('strength-label');
    if (fill) { fill.className = 'password-strength-fill'; }
    if (label) { label.textContent = ''; }
  },

  // =========================================================================
  // INDICADOR DE FUERZA DE CONTRASEÑA
  // =========================================================================

  _updatePasswordStrength() {
    const input = document.getElementById('auth-password');
    const fill = document.getElementById('strength-fill');
    const label = document.getElementById('strength-label');
    if (!input || !fill || !label) return;

    const pwd = input.value;
    let score = 0;
    if (pwd.length >= 4) score++;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    fill.className = 'password-strength-fill';
    if (pwd.length === 0) {
      label.textContent = '';
      return;
    }
    if (score <= 1) {
      fill.classList.add('strength-weak');
      label.textContent = 'Débil';
      label.style.color = '#EF4444';
    } else if (score === 2) {
      fill.classList.add('strength-fair');
      label.textContent = 'Regular';
      label.style.color = '#F59E0B';
    } else if (score === 3) {
      fill.classList.add('strength-good');
      label.textContent = 'Buena';
      label.style.color = '#3B82F6';
    } else {
      fill.classList.add('strength-strong');
      label.textContent = 'Fuerte 💪';
      label.style.color = '#22C55E';
    }
  },

  // =========================================================================
  // ANIMACIONES DE UI
  // =========================================================================

  _shakeForm() {
    const form = document.getElementById('auth-form');
    if (form) {
      form.classList.add('shake');
      setTimeout(() => form.classList.remove('shake'), 500);
    }
  },

  _setSubmitLoading(loading) {
    const btn = document.getElementById('btn-auth-submit');
    if (!btn) return;
    if (loading) {
      btn.classList.add('loading');
      btn.disabled = true;
    } else {
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  },

  // =========================================================================
  // LOGIN / REGISTER / SESIÓN
  // =========================================================================

  async login(username, password) {
    this._setSubmitLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        this._shakeForm();
        this.showToast(data.error || 'Usuario o contraseña incorrectos', 'error');
        this._setSubmitLoading(false);
        return;
      }

      this.token = data.token;
      this.currentUser = {
        username: data.username,
        email: data.email,
        savedExisting: data.savedExistingIngredients || [],
        savedPotential: data.savedPotentialIngredients || []
      };

      localStorage.setItem('smartcook_token', this.token);
      localStorage.setItem('smartcook_user', JSON.stringify(this.currentUser));

      // Sincronizar despensa del servidor → local
      if (data.savedExistingIngredients && data.savedExistingIngredients.length > 0) {
        localStorage.setItem('smartcook_existing', JSON.stringify(data.savedExistingIngredients));
        if (typeof AppModule !== 'undefined') AppModule.state.existingIngredients = [...data.savedExistingIngredients];
        if (typeof DespensaModule !== 'undefined') DespensaModule.state.existingIngredients = [...data.savedExistingIngredients];
      }
      if (data.savedPotentialIngredients && data.savedPotentialIngredients.length > 0) {
        localStorage.setItem('smartcook_potential', JSON.stringify(data.savedPotentialIngredients));
        if (typeof AppModule !== 'undefined') AppModule.state.potentialIngredients = [...data.savedPotentialIngredients];
        if (typeof DespensaModule !== 'undefined') DespensaModule.state.potentialIngredients = [...data.savedPotentialIngredients];
      }

      this.updateUiLoggedIn();
      const modal = document.getElementById('auth-modal');
      if (modal) modal.classList.remove('open');

      // Animación de éxito en el botón submit
      const btn = document.getElementById('btn-auth-submit');
      if (btn) btn.classList.add('success-pulse');

      this.showToast(`¡Bienvenido de nuevo, ${data.username}! 👨‍🍳`, 'success');

      if (typeof AppModule !== 'undefined') AppModule.renderAll();
      if (typeof DespensaModule !== 'undefined') DespensaModule.renderAll();

      if (window.location.pathname.includes('login.html')) {
        setTimeout(() => {
          const urlParams = new URLSearchParams(window.location.search);
          const redirect = urlParams.get('redirect') || 'index.html';
          window.location.href = redirect;
        }, 500);
      }

    } catch (err) {
      console.error(err);
      this._shakeForm();
      this.showToast('Error al conectar con el servidor', 'error');
    } finally {
      this._setSubmitLoading(false);
    }
  },

  async register(username, email, password) {
    this._setSubmitLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        this._shakeForm();
        this.showToast(data.error || 'No se pudo crear la cuenta', 'error');
        this._setSubmitLoading(false);
        return;
      }

      this.token = data.token;
      this.currentUser = {
        username: data.username,
        email: data.email,
        savedExisting: [],
        savedPotential: []
      };

      localStorage.setItem('smartcook_token', this.token);
      localStorage.setItem('smartcook_user', JSON.stringify(this.currentUser));

      this.updateUiLoggedIn();
      const modal = document.getElementById('auth-modal');
      if (modal) modal.classList.remove('open');
      this.showToast(`¡Cuenta creada con éxito! Bienvenido, ${data.username} 🍲`, 'success');

      // Sincronizar la despensa local actual al servidor para el nuevo usuario
      this._syncInventoryToServer();

      if (window.location.pathname.includes('login.html')) {
        setTimeout(() => {
          const urlParams = new URLSearchParams(window.location.search);
          const redirect = urlParams.get('redirect') || 'index.html';
          window.location.href = redirect;
        }, 500);
      }

    } catch (err) {
      console.error(err);
      this._shakeForm();
      this.showToast('Error al crear la cuenta', 'error');
    } finally {
      this._setSubmitLoading(false);
    }
  },

  loginAsGuest() {
    const guestUser = {
      username: 'Invitado Gourmet',
      email: '',
      isGuest: true,
      savedExisting: [],
      savedPotential: []
    };
    this.token = 'guest_' + Date.now();
    this.currentUser = guestUser;
    localStorage.setItem('smartcook_token', this.token);
    localStorage.setItem('smartcook_user', JSON.stringify(guestUser));
    this.updateUiLoggedIn();
    this.showToast('¡Has ingresado como Invitado! Puedes usar la despensa y recetario.', 'success');

    if (window.location.pathname.includes('login.html')) {
      setTimeout(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const redirect = urlParams.get('redirect') || 'index.html';
        window.location.href = redirect;
      }, 400);
    }
  },

  async checkSession() {
    if (!this.token) return;

    if (this.token.startsWith('guest_')) {
      const savedUser = localStorage.getItem('smartcook_user');
      if (savedUser) {
        try {
          this.currentUser = JSON.parse(savedUser);
          this.updateUiLoggedIn();
        } catch(e) {}
      }
      return;
    }

    const savedUser = localStorage.getItem('smartcook_user');
    if (!savedUser) {
      this.logout(true);
      return;
    }

    // Verificar con el servidor que el token sigue siendo válido
    try {
      const res = await fetch('/api/auth/me', {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${this.token}` }
      });

      if (!res.ok) {
        // Token inválido o expirado
        console.warn('Sesión expirada o inválida, cerrando sesión...');
        this.logout(true);
        return;
      }

      const data = await res.json();
      this.currentUser = {
        username: data.username,
        email: data.email,
        savedExisting: data.savedExistingIngredients || [],
        savedPotential: data.savedPotentialIngredients || []
      };

      // Actualizar localStorage con datos frescos del servidor
      localStorage.setItem('smartcook_user', JSON.stringify(this.currentUser));

      // Si el servidor tiene despensa guardada, usarla
      if (data.savedExistingIngredients && data.savedExistingIngredients.length > 0) {
        localStorage.setItem('smartcook_existing', JSON.stringify(data.savedExistingIngredients));
        if (typeof AppModule !== 'undefined') AppModule.state.existingIngredients = [...data.savedExistingIngredients];
        if (typeof DespensaModule !== 'undefined') DespensaModule.state.existingIngredients = [...data.savedExistingIngredients];
      }
      if (data.savedPotentialIngredients && data.savedPotentialIngredients.length > 0) {
        localStorage.setItem('smartcook_potential', JSON.stringify(data.savedPotentialIngredients));
        if (typeof AppModule !== 'undefined') AppModule.state.potentialIngredients = [...data.savedPotentialIngredients];
        if (typeof DespensaModule !== 'undefined') DespensaModule.state.potentialIngredients = [...data.savedPotentialIngredients];
      }

      this.updateUiLoggedIn();

    } catch (err) {
      // Si el servidor no responde, usar datos en caché del localStorage
      try {
        this.currentUser = JSON.parse(savedUser);
        this.updateUiLoggedIn();
      } catch (e) {
        this.logout(true);
      }
    }
  },

  updateUiLoggedIn() {
    if (!this.currentUser) return;

    const btnOpenAuth = document.getElementById('btn-open-auth');
    const widget = document.getElementById('user-profile-widget');
    const userName = document.getElementById('user-display-name');
    const userAvatar = document.getElementById('user-avatar-text');

    if (btnOpenAuth) btnOpenAuth.style.display = 'none';
    if (widget) widget.style.display = 'flex';
    if (userName) userName.textContent = this.currentUser.username;
    if (userAvatar) userAvatar.textContent = this.currentUser.username.charAt(0).toUpperCase();
  },

  logout(silent = false) {
    this.token = null;
    this.currentUser = null;
    localStorage.removeItem('smartcook_token');
    localStorage.removeItem('smartcook_user');

    const btnOpenAuth = document.getElementById('btn-open-auth');
    const widget = document.getElementById('user-profile-widget');

    if (btnOpenAuth) btnOpenAuth.style.display = 'inline-flex';
    if (widget) widget.style.display = 'none';

    if (!silent) {
      this.showToast('Has cerrado sesión correctamente 👋', 'success');
    }
  },

  // =========================================================================
  // SINCRONIZACIÓN DE DESPENSA
  // =========================================================================

  _syncInventoryToServer() {
    if (!this.currentUser || !this.token) return;
    
    const existing = JSON.parse(localStorage.getItem('smartcook_existing') || '[]');
    const potential = JSON.parse(localStorage.getItem('smartcook_potential') || '[]');

    fetch('/api/auth/save-inventory', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.token}`
      },
      body: JSON.stringify({
        existingIngredients: existing,
        potentialIngredients: potential
      })
    }).catch(() => {});
  },

  // =========================================================================
  // UTILIDADES
  // =========================================================================

  showToast(message, type = 'success') {
    if (typeof AppModule !== 'undefined' && AppModule.showToast) {
      AppModule.showToast(message, type);
    } else if (typeof DespensaModule !== 'undefined' && DespensaModule.showToast) {
      DespensaModule.showToast(message, type);
    }
  }
};
