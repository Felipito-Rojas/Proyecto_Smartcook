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
  _initialized: false,

  init() {
    if (this._initialized) return;
    this._initialized = true;
    this.bindEvents();
    this.checkSession();
    this.setupPergaminoTriggers();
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

    // Abrir pergamino o modal
    if (btnOpen) {
      btnOpen.addEventListener('click', (e) => {
        if (modal) {
          modal.classList.add('open');
          setTimeout(() => {
            const first = document.getElementById('auth-username');
            if (first) first.focus();
          }, 200);
        } else {
          e.preventDefault();
          this.openPergamino();
        }
      });
    }

    if (btnOpenRegister) {
      btnOpenRegister.addEventListener('click', (e) => {
        if (modal && tabRegister) {
          modal.classList.add('open');
          tabRegister.click();
          setTimeout(() => {
            const first = document.getElementById('auth-username');
            if (first) first.focus();
          }, 200);
        } else {
          e.preventDefault();
          this.openPergamino();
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
          btn.textContent = isPassword ? 'Ocultar' : 'Ver';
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
      btnLogout.addEventListener('click', (e) => {
        e.preventDefault();
        this.logout();
      });
    }

    // Toggle desplegable de perfil de usuario
    const userAvatarBtn = document.getElementById('user-avatar-btn');
    const userDropdownMenu = document.getElementById('user-dropdown-menu');
    if (userAvatarBtn && userDropdownMenu) {
      userAvatarBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = userDropdownMenu.style.display === 'block';
        userDropdownMenu.style.display = isOpen ? 'none' : 'block';
        userAvatarBtn.setAttribute('aria-expanded', (!isOpen).toString());
      });

      // Cerrar al hacer clic fuera del widget
      document.addEventListener('click', (e) => {
        if (!e.target.closest('#user-profile-widget')) {
          userDropdownMenu.style.display = 'none';
          userAvatarBtn.setAttribute('aria-expanded', 'false');
        }
      });

      // Cerrar con Escape
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && userDropdownMenu.style.display === 'block') {
          userDropdownMenu.style.display = 'none';
          userAvatarBtn.setAttribute('aria-expanded', 'false');
        }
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
      label.textContent = 'Fuerte';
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
        role: data.role || (data.username === 'chef_demo' ? 'ADMIN' : 'USER'),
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

      this.showToast(`¡Bienvenido de nuevo, ${data.username}!`, 'success');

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
        role: data.role || (data.username === 'chef_demo' ? 'ADMIN' : 'USER'),
        savedExisting: [],
        savedPotential: []
      };

      localStorage.setItem('smartcook_token', this.token);
      localStorage.setItem('smartcook_user', JSON.stringify(this.currentUser));

      this.updateUiLoggedIn();
      const modal = document.getElementById('auth-modal');
      if (modal) modal.classList.remove('open');
      this.showToast(`¡Cuenta creada con éxito! Bienvenido, ${data.username}`, 'success');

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
        role: data.role || (data.username === 'chef_demo' ? 'ADMIN' : 'USER'),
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
    const btnOpenRegister = document.getElementById('btn-open-register');
    const widget = document.getElementById('user-profile-widget');
    const userName = document.getElementById('user-display-name');
    const userAvatar = document.getElementById('user-avatar-text');
    const dropdownAvatar = document.getElementById('dropdown-user-avatar');
    const dropdownName = document.getElementById('dropdown-user-name');
    const dropdownEmail = document.getElementById('dropdown-user-email');
    const dropdownRole = document.getElementById('dropdown-user-role');

    if (btnOpenAuth) btnOpenAuth.style.display = 'none';
    if (btnOpenRegister) btnOpenRegister.style.display = 'none';
    if (widget) widget.style.display = 'inline-flex';

    const uname = this.currentUser.username || 'Chef';
    const initial = uname.charAt(0).toUpperCase();
    const isAdmin = this.currentUser.role === 'ADMIN' || uname.toLowerCase() === 'chef_demo';
    
    // Control de visibilidad de enlaces exclusivos de Administrador en el menú principal
    document.querySelectorAll('.nav-admin-only').forEach(el => {
      el.style.display = isAdmin ? 'inline-flex' : 'none';
    });

    if (userAvatar) userAvatar.textContent = initial;
    if (dropdownAvatar) dropdownAvatar.textContent = initial;
    if (userName) userName.textContent = uname;
    if (dropdownName) {
      dropdownName.innerHTML = isAdmin ? `${uname} <span style="display:inline-block; font-size:0.7rem; background:#FFEDD5; color:#C2410C; border:1px solid #FDBA74; border-radius:999px; padding:0.1rem 0.45rem; vertical-align:middle; margin-left:0.35rem; font-weight:800;">ADMIN</span>` : uname;
    }
    if (dropdownEmail) dropdownEmail.textContent = this.currentUser.email || (this.currentUser.isGuest ? 'Modo Invitado Activo' : 'Sesión Activa');
    
    let displayRole = 'Chef Gourmet';
    if (isAdmin) {
      displayRole = '⭐ Administrador Master';
    } else if (this.currentUser.isGuest) {
      displayRole = 'Invitado de Honor';
    }
    if (dropdownRole) dropdownRole.textContent = displayRole;

    // Inyectar sección exclusiva de administración en el menú flotante
    const dropdownLinks = document.querySelector('.user-dropdown-links');
    if (dropdownLinks) {
      let adminBox = dropdownLinks.querySelector('.user-dropdown-admin-box');
      if (isAdmin) {
        if (!adminBox) {
          adminBox = document.createElement('div');
          adminBox.className = 'user-dropdown-admin-box';
          adminBox.innerHTML = `
            <span class="user-dropdown-admin-label">Modo Administrador</span>
            <a href="database.html" class="user-dropdown-item admin-item">
              <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 7c0-1.657 3.582-3 8-3s8 1.343 8 3v10c0 1.657-3.582 3-8 3s-8-1.343-8-3V7z"></path><path d="M4 12c0 1.657 3.582 3 8 3s8-1.343 8-3"></path></svg>
              <span>Data Base (PostgreSQL)</span>
            </a>
          `;
          dropdownLinks.appendChild(adminBox);
        }
      } else if (adminBox) {
        adminBox.remove();
      }
    }

    // Si estamos en login.html y hay usuario activo, renderizar la tarjeta de perfil activa con glassmorfismo 50%
    if (window.location.pathname.includes('login.html')) {
      const card = document.querySelector('.auth-page-card');
      if (card && !card.querySelector('.profile-active-card')) {
        const initial = (this.currentUser.username || 'C').charAt(0).toUpperCase();
        const role = isAdmin ? '⭐ Administrador Master' : (this.currentUser.isGuest ? 'Invitado de Honor' : 'Chef Gourmet Registrado');
        const pantryCount = this._getPantryCount();

        card.innerHTML = `
          <div class="profile-active-card">
            <div class="profile-avatar-large">${initial}</div>
            <span class="profile-role-badge">${role}</span>
            <h2 class="profile-user-name">${this.currentUser.username}</h2>
            <p class="profile-user-email">${this.currentUser.email || 'Sesión activa en tu navegador'}</p>

            <div class="profile-stats-grid">
              <div class="profile-stat-box">
                <span class="profile-stat-num">${pantryCount}</span>
                <span class="profile-stat-lbl">Ingredientes en Despensa</span>
              </div>
              <div class="profile-stat-box">
                <span class="profile-stat-num">16.822</span>
                <span class="profile-stat-lbl">Recetas en Español</span>
              </div>
            </div>

            <div class="profile-actions-strip">
              <a href="despensa.html" class="btn-profile-primary">
                <span>Ir a Mi Despensa IA</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </a>
              <a href="recetario.html" class="btn-profile-secondary">
                <span>Abrir Gran Recetario</span>
              </a>
              <button type="button" class="btn-profile-logout" id="btn-page-logout">
                Cerrar Sesión
              </button>
            </div>
          </div>
        `;

        const btnLogout = card.querySelector('#btn-page-logout');
        if (btnLogout) {
          btnLogout.addEventListener('click', () => {
            this.logout();
            window.location.reload();
          });
        }
      }
    }
  },

  logout(silent = false) {
    this.token = null;
    this.currentUser = null;
    localStorage.removeItem('smartcook_token');
    localStorage.removeItem('smartcook_user');

    const btnOpenAuth = document.getElementById('btn-open-auth');
    const btnOpenRegister = document.getElementById('btn-open-register');
    const widget = document.getElementById('user-profile-widget');
    const userDropdownMenu = document.getElementById('user-dropdown-menu');
    const userAvatarBtn = document.getElementById('user-avatar-btn');

    if (btnOpenAuth) btnOpenAuth.style.display = 'inline-flex';
    if (btnOpenRegister) btnOpenRegister.style.display = 'inline-flex';
    if (widget) widget.style.display = 'none';
    if (userDropdownMenu) userDropdownMenu.style.display = 'none';
    if (userAvatarBtn) userAvatarBtn.setAttribute('aria-expanded', 'false');

    // Ocultar enlaces de administrador al cerrar sesión
    document.querySelectorAll('.nav-admin-only').forEach(el => {
      el.style.display = 'none';
    });
    const adminBox = document.querySelector('.user-dropdown-admin-box');
    if (adminBox) adminBox.remove();

    if (!silent) {
      this.showToast('Has cerrado sesión correctamente', 'success');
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
    } else {
      // Fallback nativo si no hay módulo de toast cargado
      let rack = document.getElementById('toast-container');
      if (!rack) {
        rack = document.createElement('div');
        rack.id = 'toast-container';
        rack.className = 'toast-notifications-rack';
        document.body.appendChild(rack);
      }
      const toast = document.createElement('div');
      toast.className = `toast-notification ${type}`;
      toast.textContent = message;
      rack.appendChild(toast);
      setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
      }, 3500);
    }
  },

  // =========================================================================
  // SISTEMA DESPLEGABLE TIPO PERGAMINO GLASSMÓRFICO (ANCHO DEL 50%)
  // =========================================================================

  setupPergaminoTriggers() {
    // Interceptar enlaces de "Ingresar" que van a login.html (si no estamos en login.html)
    document.querySelectorAll('.btn-nav-login').forEach(link => {
      link.addEventListener('click', (e) => {
        if (!window.location.pathname.endsWith('login.html')) {
          e.preventDefault();
          this.openPergamino();
        }
      });
    });

    // Tecla Escape para cerrar
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closePergamino();
      }
    });
  },

  openPergamino() {
    let backdrop = document.getElementById('pergamino-auth-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'pergamino-auth-backdrop';
      backdrop.className = 'pergamino-backdrop';
      document.body.appendChild(backdrop);

      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          this.closePergamino();
        }
      });
    }

    this._renderPergaminoContent(backdrop);

    requestAnimationFrame(() => {
      backdrop.classList.add('open');
      document.body.classList.add('pergamino-open');
    });
  },

  closePergamino() {
    const backdrop = document.getElementById('pergamino-auth-backdrop');
    if (backdrop) {
      backdrop.classList.remove('open');
      document.body.classList.remove('pergamino-open');
    }
  },

  _getPantryCount() {
    try {
      const data = sessionStorage.getItem('smartcook_pantry_ingredients') || 
                   localStorage.getItem('smartcook_pantry_ingredients');
      if (data) {
        const arr = JSON.parse(data);
        return Array.isArray(arr) ? arr.length : 0;
      }
    } catch(e) {}
    return 0;
  },

  _renderPergaminoContent(backdrop) {
    if (this.currentUser) {
      // ESTADO A: PERFIL DE USUARIO LOGUEADO
      const initial = (this.currentUser.username || 'C').charAt(0).toUpperCase();
      const role = this.currentUser.isGuest ? 'Invitado de Honor' : 'Chef Gourmet Registrado';
      const pantryCount = this._getPantryCount();

      backdrop.innerHTML = `
        <div class="pergamino-profile-card">
          <button class="btn-close-pergamino" id="btn-close-pergamino" title="Cerrar ventana">&times;</button>
          
          <div class="profile-active-card">
            <div class="profile-avatar-large">${initial}</div>
            <span class="profile-role-badge">${role}</span>
            <h2 class="profile-user-name">${this.currentUser.username}</h2>
            <p class="profile-user-email">${this.currentUser.email || 'Sesión activa en tu navegador'}</p>

            <div class="profile-stats-grid">
              <div class="profile-stat-box">
                <span class="profile-stat-num">${pantryCount}</span>
                <span class="profile-stat-lbl">Ingredientes en Despensa</span>
              </div>
              <div class="profile-stat-box">
                <span class="profile-stat-num">16.822</span>
                <span class="profile-stat-lbl">Recetas en Español</span>
              </div>
            </div>

            <div class="profile-actions-strip">
              <a href="despensa.html" class="btn-profile-primary">
                <span>Ir a Mi Despensa IA</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </a>
              <a href="recetario.html" class="btn-profile-secondary">
                <span>Abrir Gran Recetario</span>
              </a>
              <button type="button" class="btn-profile-logout" id="btn-pergamino-logout">
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      `;

      const btnClose = backdrop.querySelector('#btn-close-pergamino');
      if (btnClose) btnClose.addEventListener('click', () => this.closePergamino());

      const btnLogout = backdrop.querySelector('#btn-pergamino-logout');
      if (btnLogout) {
        btnLogout.addEventListener('click', () => {
          this.logout();
          this._renderPergaminoContent(backdrop);
        });
      }

    } else {
      // ESTADO B: INICIO DE SESIÓN / REGISTRO / INVITADO (GLASSMORFISMO DEL 50%)
      backdrop.innerHTML = `
        <div class="pergamino-profile-card">
          <button class="btn-close-pergamino" id="btn-close-pergamino" title="Cerrar ventana">&times;</button>

          <div class="auth-header-brand" style="margin-bottom: 1.25rem;">
            <div class="auth-logo-badge">
              <img src="images/logo.jpg" alt="SmartcookIA" class="auth-logo-img">
            </div>
            <h2 class="auth-page-title" style="font-size: 1.75rem; margin-bottom: 0.25rem;">Tu Cocina Personal</h2>
            <p class="auth-page-subtitle">Accede a tu recetario inteligente y despensa sincronizada</p>
          </div>

          <!-- BOTÓN GUEST ENTRAR COMO INVITADO -->
          <div class="guest-entry-box" style="margin-bottom: 1.15rem;">
            <button type="button" class="btn-guest-entry" id="btn-pergamino-guest" title="Acceder de inmediato sin crear cuenta">
              <div class="guest-entry-icon" style="font-weight: 800; font-size: 0.85rem; letter-spacing: 0.05em; color: var(--accent-gold, #C8954E);">GUEST</div>
              <div class="guest-entry-text">
                <span class="guest-entry-headline">Entrar como Invitado</span>
                <span class="guest-entry-caption">Explora sin registro con acceso inmediato a despensa y recetas</span>
              </div>
              <span class="guest-entry-arrow">&rarr;</span>
            </button>
          </div>

          <div class="auth-divider" style="margin: 0.95rem 0;">
            <span>o accede con tu cuenta</span>
          </div>

          <!-- Switch Iniciar Sesión / Crear Cuenta -->
          <div class="auth-segmented-switch" style="margin-bottom: 1.25rem;">
            <button type="button" class="auth-mode-tab-btn active" id="tab-pergamino-login">Iniciar Sesión</button>
            <button type="button" class="auth-mode-tab-btn" id="tab-pergamino-register">Crear Cuenta</button>
          </div>

          <form id="pergamino-auth-form" class="auth-editorial-form">
            <div class="form-field-unit">
              <label for="pergamino-input-username">Nombre de Usuario</label>
              <div class="form-input-wrapper">
                <span class="form-input-icon">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                </span>
                <input type="text" id="pergamino-input-username" class="form-input-control" placeholder="Ej. chef_gourmet" required autocomplete="username">
              </div>
            </div>

            <div class="form-field-unit" id="pergamino-group-email" style="display: none;">
              <label for="pergamino-input-email">Correo Electrónico (opcional)</label>
              <div class="form-input-wrapper">
                <span class="form-input-icon">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                </span>
                <input type="email" id="pergamino-input-email" class="form-input-control" placeholder="tu@cocina.com" autocomplete="email">
              </div>
            </div>

            <div class="form-field-unit">
              <label for="pergamino-input-password">Contraseña</label>
              <div class="form-input-wrapper">
                <span class="form-input-icon">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                </span>
                <input type="password" id="pergamino-input-password" class="form-input-control" placeholder="Tu contraseña segura" required autocomplete="current-password">
              </div>
            </div>

            <button type="submit" class="btn-auth-editorial-submit" id="btn-pergamino-submit">
              <span class="btn-label" id="pergamino-submit-label">Entrar a mi Cocina</span>
              <span class="btn-arrow">&rarr;</span>
            </button>
          </form>

          <div class="auth-divider" style="margin: 0.95rem 0;">
            <span>o acceso de prueba</span>
          </div>

          <button type="button" class="btn-demo-access" id="btn-pergamino-demo">
            Entrar rápido con Usuario Demo (chef_demo)
          </button>
        </div>
      `;

      let currentMode = 'login';
      const btnClose = backdrop.querySelector('#btn-close-pergamino');
      if (btnClose) btnClose.addEventListener('click', () => this.closePergamino());

      const btnGuest = backdrop.querySelector('#btn-pergamino-guest');
      if (btnGuest) {
        btnGuest.addEventListener('click', () => {
          this.loginAsGuest();
          this._renderPergaminoContent(backdrop);
        });
      }

      const btnDemo = backdrop.querySelector('#btn-pergamino-demo');
      if (btnDemo) {
        btnDemo.addEventListener('click', async () => {
          await this.login('chef_demo', 'cook1234');
          this._renderPergaminoContent(backdrop);
        });
      }

      const tabLogin = backdrop.querySelector('#tab-pergamino-login');
      const tabReg = backdrop.querySelector('#tab-pergamino-register');
      const emailGroup = backdrop.querySelector('#pergamino-group-email');
      const submitLabel = backdrop.querySelector('#pergamino-submit-label');

      if (tabLogin && tabReg) {
        tabLogin.addEventListener('click', () => {
          currentMode = 'login';
          tabLogin.classList.add('active');
          tabReg.classList.remove('active');
          if (emailGroup) emailGroup.style.display = 'none';
          if (submitLabel) submitLabel.textContent = 'Entrar a mi Cocina';
        });

        tabReg.addEventListener('click', () => {
          currentMode = 'register';
          tabReg.classList.add('active');
          tabLogin.classList.remove('active');
          if (emailGroup) emailGroup.style.display = 'block';
          if (submitLabel) submitLabel.textContent = 'Crear mi Cuenta';
        });
      }

      const form = backdrop.querySelector('#pergamino-auth-form');
      if (form) {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const u = (backdrop.querySelector('#pergamino-input-username')?.value || '').trim();
          const p = backdrop.querySelector('#pergamino-input-password')?.value || '';
          const em = (backdrop.querySelector('#pergamino-input-email')?.value || '').trim();

          if (!u || !p) {
            this.showToast('Por favor completa todos los campos requeridos', 'error');
            return;
          }

          if (currentMode === 'register') {
            await this.register(u, em, p);
          } else {
            await this.login(u, p);
          }
          this._renderPergaminoContent(backdrop);
        });
      }
    }
  }
};

// Auto-inicialización global para asegurar que AuthModule funcione en todas las páginas (incluyendo index.html)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (typeof AuthModule !== 'undefined') AuthModule.init();
  });
} else {
  if (typeof AuthModule !== 'undefined') AuthModule.init();
}

