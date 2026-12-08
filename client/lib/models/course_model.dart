class CourseModel {
  final int id;
  final int userId;
  final String name;
  final int tasksCount;
  final int completedTasksCount;
  final int overdueTasksCount;
  final String? createdAt;
  final String? updatedAt;

  CourseModel({
    required this.id,
    required this.userId,
    required this.name,
    this.tasksCount = 0,
    this.completedTasksCount = 0,
    this.overdueTasksCount = 0,
    this.createdAt,
    this.updatedAt,
  });

  CourseModel copyWith({
    int? id,
    int? userId,
    String? name,
    int? tasksCount,
    int? completedTasksCount,
    int? overdueTasksCount,
    String? createdAt,
    String? updatedAt,
  }) {
    return CourseModel(
      id: id ?? this.id,
      userId: userId ?? this.userId,
      name: name ?? this.name,
      tasksCount: tasksCount ?? this.tasksCount,
      completedTasksCount: completedTasksCount ?? this.completedTasksCount,
      overdueTasksCount: overdueTasksCount ?? this.overdueTasksCount,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  // Mengubah JSON Laravel menjadi CourseModel
  factory CourseModel.fromJson(Map<String, dynamic> json) {
    return CourseModel(
      id: _toInt(json['id']),
      userId: _toInt(json['user_id']),
      name: json['name']?.toString() ?? '',
      tasksCount: _toInt(json['tasks_count']),
      completedTasksCount: _toInt(json['completed_tasks_count']),
      overdueTasksCount: _toInt(json['overdue_tasks_count']),
      createdAt: json['created_at']?.toString(),
      updatedAt: json['updated_at']?.toString(),
    );
  }

  // Mengubah CourseModel menjadi JSON
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'user_id': userId,
      'name': name,
      'tasks_count': tasksCount,
      'completed_tasks_count': completedTasksCount,
      'overdue_tasks_count': overdueTasksCount,
      'created_at': createdAt,
      'updated_at': updatedAt,
    };
  }

  // Membantu mengubah nilai menjadi integer
  static int _toInt(dynamic value) {
    if (value == null) return 0;
    if (value is int) return value;

    return int.tryParse(value.toString()) ?? 0;
  }
}
```[cite: 149]