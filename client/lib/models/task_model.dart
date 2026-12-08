class TaskModel {
  final int id;
  final int userId;
  final int? courseId;

  final String title;
  final String? description;
  final String? deadline;

  final String priority;
  final String status;
  final int progress;

  final bool isOverdue;

  final String? inviteCode;
  final String? myRole;

  final int membersCount;
  final int subtasksCount;

  final Map<String, dynamic>? course;
  final List> members;
  final List> subtasks;

  final String? createdAt;
  final String? updatedAt;

  TaskModel({
    required this.id,
    required this.userId,
    this.courseId,
    required this.title,
    this.description,
    this.deadline,
    required this.priority,
    required this.status,
    this.progress = 0,
    this.isOverdue = false,
    this.inviteCode,
    this.myRole,
    this.membersCount = 0,
    this.subtasksCount = 0,
    this.course,
    this.members = const [],
    this.subtasks = const [],
    this.createdAt,
    this.updatedAt,
  });

  String get courseTitle => course?['name']?.toString() ?? '';

  double get progressFraction => (progress.clamp(0, 100)) / 100.0;

  TaskModel copyWith({
    int? id,
    int? userId,
    int? courseId,
    String? title,
    String? description,
    String? deadline,
    String? priority,
    String? status,
    int? progress,
    bool? isOverdue,
    String? inviteCode,
    String? myRole,
    int? membersCount,
    int? subtasksCount,
    Map<String, dynamic>? course,
    List>? members,
    List>? subtasks,
    String? createdAt,
    String? updatedAt,
  }) {
    return TaskModel(
      id: id ?? this.id,
      userId: userId ?? this.userId,
      courseId: courseId ?? this.courseId,
      title: title ?? this.title,
      description: description ?? this.description,
      deadline: deadline ?? this.deadline,
      priority: priority ?? this.priority,
      status: status ?? this.status,
      progress: progress ?? this.progress,
      isOverdue: isOverdue ?? this.isOverdue,
      inviteCode: inviteCode ?? this.inviteCode,
      myRole: myRole ?? this.myRole,
      membersCount: membersCount ?? this.membersCount,
      subtasksCount: subtasksCount ?? this.subtasksCount,
      course: course ?? this.course,
      members: members ?? this.members,
      subtasks: subtasks ?? this.subtasks,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  // Mengubah JSON Laravel menjadi TaskModel
  factory TaskModel.fromJson(Map<String, dynamic> json) {
    return TaskModel(
      id: _toInt(json['id']),
      userId: _toInt(json['user_id']),
      courseId: json['course_id'] == null ? null : _toInt(json['course_id']),

      title: json['title']?.toString() ?? '',
      description: json['description']?.toString(),
      deadline: json['deadline']?.toString(),

      priority: json['priority']?.toString() ?? 'sedang',
      status: json['status']?.toString() ?? 'belum_dimulai',
      progress: _toInt(json['progress']),

      isOverdue: _toBool(json['is_overdue']),

      inviteCode: json['invite_code']?.toString(),
      myRole: json['my_role']?.toString(),

      membersCount: _toInt(json['members_count']),
      subtasksCount: _toInt(json['subtasks_count']),

      course: _toMap(json['course']),
      members: _toMapList(json['members']),
      subtasks: _toMapList(json['subtasks']),

      createdAt: json['created_at']?.toString(),
      updatedAt: json['updated_at']?.toString(),
    );
  }

  // Mengubah TaskModel menjadi JSON
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'user_id': userId,
      'course_id': courseId,
      'title': title,
      'description': description,
      'deadline': deadline,
      'priority': priority,
      'status': status,
      'progress': progress,
      'is_overdue': isOverdue,
      'invite_code': inviteCode,
      'my_role': myRole,
      'members_count': membersCount,
      'subtasks_count': subtasksCount,
      'course': course,
      'members': members,
      'subtasks': subtasks,
      'created_at': createdAt,
      'updated_at': updatedAt,
    };
  }

  static int _toInt(dynamic value) {
    if (value == null) return 0;
    if (value is int) return value;
    return int.tryParse(value.toString()) ?? 0;
  }

  static bool _toBool(dynamic value) {
    if (value is bool) return value;
    if (value == 1 || value == '1' || value == 'true') {
      return true;
    }
    return false;
  }

  static Map<String, dynamic>? _toMap(dynamic value) {
    if (value is Map) {
      return Map<String, dynamic>.from(value);
    }
    return null;
  }

  static List> _toMapList(dynamic value) {
    if (value is! List) return [];

    return value
        .whereType()
        .map((item) => Map<String, dynamic>.from(item))
        .toList();
  }
}
```[cite: 152]