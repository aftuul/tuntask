import 'package:flutter/material.dart';
import '../state/screen_ui_state.dart';

class AuthScreen extends StatefulWidget {
  final ScreenUiState<void> state;
  final Future<void> Function({
    required String email,
    required String password,
  }) onLogin;
  final Future<void> Function({
    required String name,
    required String email,
    required String password,
    required String passwordConfirmation,
    String? phone,
  }) onRegister;
  final VoidCallback? onClearErrors;

  const AuthScreen({
    super.key,
    required this.state,
    required this.onLogin,
    required this.onRegister,
    this.onClearErrors,
  });

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  bool _isRegisterMode = false;
  bool _obscurePassword = true;
  bool _obscureConfirm = true;

  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmController = TextEditingController();
  final _phoneController = TextEditingController();

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _confirmController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  void _switchMode(bool registerMode) {
    if (_isRegisterMode == registerMode) return;
    setState(() {
      _isRegisterMode = registerMode;
    });
    widget.onClearErrors?.call();
  }

  Future<void> _submit() async {
    final email = _emailController.text.trim();
    final password = _passwordController.text;

    if (_isRegisterMode) {
      await widget.onRegister(
        name: _nameController.text.trim(),
        email: email,
        password: password,
        passwordConfirmation: _confirmController.text,
        phone: _phoneController.text.trim().isEmpty
            ? null
            : _phoneController.text.trim(),
      );
    } else {
      await widget.onLogin(
        email: email,
        password: password,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final isLoading = widget.state.status == ScreenStatus.loading;
    final generalError = widget.state.message;

    return Scaffold(
      appBar: AppBar(
        title: Text(_isRegisterMode ? 'Daftar · TunTask' : 'Masuk · TunTask'),
      ),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'TunTask',
                    style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    _isRegisterMode
                        ? 'Buat akun baru untuk mengelola tugas dan mata kuliah.'
                        : 'Masuk untuk mengakses tugas, tenggat waktu, dan progres kuliah.',
                  ),
                  const SizedBox(height: 16),
                  SegmentedButton<bool>(
                    segments: const [
                      ButtonSegment<bool>(
                        value: false,
                        label: Text('Masuk'),
                        icon: Icon(Icons.login),
                      ),
                      ButtonSegment<bool>(
                        value: true,
                        label: Text('Daftar'),
                        icon: Icon(Icons.person_add_outlined),
                      ),
                    ],
                    selected: {_isRegisterMode},
                    onSelectionChanged: isLoading
                        ? null
                        : (selection) => _switchMode(selection.first),
                  ),
                  const SizedBox(height: 16),
                  if (generalError != null && generalError.isNotEmpty) ...[
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Colors.red.shade50,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: Colors.red.shade200),
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Icon(
                            Icons.error_outline,
                            color: Colors.red.shade700,
                            size: 20,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              generalError,
                              style: TextStyle(color: Colors.red.shade800),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                  ],
                  if (_isRegisterMode) ...[
                    TextField(
                      controller: _nameController,
                      textInputAction: TextInputAction.next,
                      onChanged: (_) => widget.onClearErrors?.call(),
                      decoration: InputDecoration(
                        labelText: 'Nama Lengkap',
                        border: const OutlineInputBorder(),
                        prefixIcon: const Icon(Icons.person_outline),
                        errorText: widget.state.fieldError('name'),
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  TextField(
                    controller: _emailController,
                    keyboardType: TextInputType.emailAddress,
                    textInputAction: TextInputAction.next,
                    onChanged: (_) => widget.onClearErrors?.call(),
                    decoration: InputDecoration(
                      labelText: 'Email',
                      border: const OutlineInputBorder(),
                      prefixIcon: const Icon(Icons.email_outlined),
                      errorText: widget.state.fieldError('email'),
                    ),
                  ),
                  const SizedBox(height: 12),
                  if (_isRegisterMode) ...[
                    TextField(
                      controller: _phoneController,
                      keyboardType: TextInputType.phone,
                      textInputAction: TextInputAction.next,
                      onChanged: (_) => widget.onClearErrors?.call(),
                      decoration: InputDecoration(
                        labelText: 'No. HP (Opsional)',
                        border: const OutlineInputBorder(),
                        prefixIcon: const Icon(Icons.phone_outlined),
                        errorText: widget.state.fieldError('phone'),
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  TextField(
                    controller: _passwordController,
                    obscureText: _obscurePassword,
                    textInputAction: _isRegisterMode
                        ? TextInputAction.next
                        : TextInputAction.done,
                    onChanged: (_) => widget.onClearErrors?.call(),
                    onSubmitted: (_) => isLoading ? null : _submit(),
                    decoration: InputDecoration(
                      labelText: 'Kata Sandi',
                      border: const OutlineInputBorder(),
                      prefixIcon: const Icon(Icons.lock_outline),
                      errorText: widget.state.fieldError('password'),
                      suffixIcon: IconButton(
                        onPressed: () =>
                            setState(() => _obscurePassword = !_obscurePassword),
                        icon: Icon(
                          _obscurePassword
                              ? Icons.visibility_outlined
                              : Icons.visibility_off_outlined,
                        ),
                      ),
                    ),
                  ),
                  if (_isRegisterMode) ...[
                    const SizedBox(height: 12),
                    TextField(
                      controller: _confirmController,
                      obscureText: _obscureConfirm,
                      textInputAction: TextInputAction.done,
                      onChanged: (_) => widget.onClearErrors?.call(),
                      onSubmitted: (_) => isLoading ? null : _submit(),
                      decoration: InputDecoration(
                        labelText: 'Konfirmasi Kata Sandi',
                        border: const OutlineInputBorder(),
                        prefixIcon: const Icon(Icons.lock_reset_outlined),
                        errorText: widget.state.fieldError('password_confirmation'),
                        suffixIcon: IconButton(
                          onPressed: () =>
                              setState(() => _obscureConfirm = !_obscureConfirm),
                          icon: Icon(
                            _obscureConfirm
                                ? Icons.visibility_outlined
                                : Icons.visibility_off_outlined,
                          ),
                        ),
                      ),
                    ),
                  ],
                  const SizedBox(height: 20),
                  FilledButton(
                    onPressed: isLoading ? null : _submit,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      child: isLoading
                          ? const SizedBox(
                              height: 20,
                              width: 20,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : Text(_isRegisterMode ? 'Daftar Akun' : 'Masuk'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}