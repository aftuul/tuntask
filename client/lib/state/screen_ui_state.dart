enum ScreenStatus { initial, loading, empty, success, error }

class ScreenUiState<T> {
  final ScreenStatus status;
  final T? data;
  final String? message;
  final Map<String, List<String>> fieldErrors;
  final bool isFromCache;
  final bool isSyncing;
  final int pendingQueueCount;

  const ScreenUiState({
    this.status = ScreenStatus.initial,
    this.data,
    this.message,
    this.fieldErrors = const {},
    this.isFromCache = false,
    this.isSyncing = false,
    this.pendingQueueCount = 0,
  });

  String? fieldError(String fieldName) {
    final errors = fieldErrors[fieldName];
    if (errors == null || errors.isEmpty) return null;
    return errors.first;
  }

  ScreenUiState<T> copyWith({
    ScreenStatus? status,
    T? data,
    String? message,
    Map<String, List<String>>? fieldErrors,
    bool? isFromCache,
    bool? isSyncing,
    int? pendingQueueCount,
    bool clearMessage = false,
    bool clearFieldErrors = false,
  }) {
    return ScreenUiState<T>(
      status: status ?? this.status,
      data: data ?? this.data,
      message: clearMessage ? null : (message ?? this.message),
      fieldErrors: clearFieldErrors ? const {} : (fieldErrors ?? this.fieldErrors),
      isFromCache: isFromCache ?? this.isFromCache,
      isSyncing: isSyncing ?? this.isSyncing,
      pendingQueueCount: pendingQueueCount ?? this.pendingQueueCount,
    );
  }
}