class SubtaskModel {
  final int id;
  final int taskId;
  final int? assigneeId;
  final Map<String, dynamic>? assignee;
  final String title;
  final int progress;
  final String? createdAt;
  final String? updatedAt;

  SubtaskModel({
    required this.id,
    required this.taskId,
    this.assigneeId,
    this.assignee,
    required this.title,
    this.progress = 0,
    this.createdAt,
    this.updatedAt,
  });

  SubtaskModel copyWith({
    int? id,
    int? taskId,
    int? assigneeId,
    Map<String, dynamic>? assignee,
    String? title,
    int? progress,
    String? createdAt,
    String? updatedAt,
  }) {
    return SubtaskModel(
      id: id ?? this.id,
      taskId: taskId ?? this.taskId,
      assigneeId: assigneeId ?? this.assigneeId,
      assignee: assignee ?? this.assignee,
      title: title ?? this.title,
      progress: progress ?? this.progress,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  factory SubtaskModel.fromJson(Map<String, dynamic> json) {
    return SubtaskModel(
      id: _toInt(json['id']),
      taskId: _toInt(json['task_id']),
      assigneeId: json['assignee_id'] == null
          ? null
          : _toInt(json['assignee_id']),
      assignee: _toMap(json['assignee']),
      title: json['title']?.toString() ?? '',
      progress: _toInt(json['progress']),
      createdAt: json['created_at']?.toString(),
      updatedAt: json['updated_at']?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'task_id': taskId,
      'assignee_id': assigneeId,
      'assignee': assignee,
      'title': title,
      'progress': progress,
      'created_at': createdAt,
      'updated_at': updatedAt,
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
```[cite: 150]