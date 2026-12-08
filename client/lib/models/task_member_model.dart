class TaskMemberModel {
  final int id;
  final int taskId;
  final int userId;
  final String role;
  final Map<String, dynamic>? user;
  final String? createdAt;

  TaskMemberModel({
    required this.id,
    required this.taskId,
    required this.userId,
    required this.role,
    this.user,
    this.createdAt,
  });

  TaskMemberModel copyWith({
    int? id,
    int? taskId,
    int? userId,
    String? role,
    Map<String, dynamic>? user,
    String? createdAt,
  }) {
    return TaskMemberModel(
      id: id ?? this.id,
      taskId: taskId ?? this.taskId,
      userId: userId ?? this.userId,
      role: role ?? this.role,
      user: user ?? this.user,
      createdAt: createdAt ?? this.createdAt,
    );
  }

  factory TaskMemberModel.fromJson(Map<String, dynamic> json) {
    return TaskMemberModel(
      id: _toInt(json['id']),
      taskId: _toInt(json['task_id']),
      userId: _toInt(json['user_id']),
      role: json['role']?.toString() ?? '',
      user: _toMap(json['user']),
      createdAt: json['created_at']?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'task_id': taskId,
      'user_id': userId,
      'role': role,
      'user': user,
      'created_at': createdAt,
    };
  }

  static int _toInt(dynamic value) {
    if (value is int) return value;
    return int.tryParse(value?.toString() ?? '') ?? 0;
  }

  static Map<String, dynamic>? _toMap(dynamic value) {
    if (value is Map) {
      return Map<String, dynamic>.from(value);
    }
    return null;
  }
}
```[cite: 151]