-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 04, 2026 at 03:17 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `tuntask`
--

-- --------------------------------------------------------

--
-- Table structure for table `cache`
--

CREATE TABLE `cache` (
  `key` varchar(255) NOT NULL,
  `value` mediumtext NOT NULL,
  `expiration` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `cache`
--

INSERT INTO `cache` (`key`, `value`, `expiration`) VALUES
('5c785c036466adea360111aa28563bfd556b5fba', 'i:2;', 1796392251),
('5c785c036466adea360111aa28563bfd556b5fba:timer', 'i:1796392251;', 1796392251),
('idempotency:07ccb95db08685ee0e3d914ba6608dc3c51121d0', 'a:3:{s:6:\"status\";i:201;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:271:\"{\"message\":\"Sub-tugas berhasil ditambahkan\",\"data\":{\"id\":2,\"task_id\":16,\"assignee_id\":6,\"assignee\":{\"id\":6,\"name\":\"Ohyul\",\"email\":\"ohyul@gmail.com\"},\"title\":\"Membuat dokumen\",\"progress\":0,\"created_at\":\"2026-12-04T20:51:32+07:00\",\"updated_at\":\"2026-12-04T20:51:32+07:00\"}}\";}', 1796478692),
('idempotency:0df9ac1b6d18603b30b47344162f24c6bf9f4f8f', 'a:3:{s:6:\"status\";i:200;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:415:\"{\"message\":\"Sub-tugas berhasil diperbarui\",\"data\":{\"subtask\":{\"id\":2,\"task_id\":16,\"assignee_id\":6,\"assignee\":{\"id\":6,\"name\":\"Ohyul\",\"email\":\"ohyul@gmail.com\"},\"title\":\"Membuat dokumen\",\"progress\":75,\"created_at\":\"2026-12-04T20:51:32+07:00\",\"updated_at\":\"2026-12-04T20:52:27+07:00\"},\"task_progress\":75,\"task_status\":\"sedang_dikerjakan\",\"gamification\":{\"xp_gained\":5,\"streak\":1,\"reason\":\"Progres meningkat (+5 XP)\"}}}\";}', 1796478747),
('idempotency:0fc7f4c99cd9cc9414a8669bc86d37c4f23c5ca2', 'a:3:{s:6:\"status\";i:201;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:402:\"{\"message\":\"Tugas berhasil ditambahkan\",\"data\":{\"id\":16,\"user_id\":1,\"course_id\":9,\"course\":{\"id\":9,\"name\":\"Sistem Web Lanjut\"},\"title\":\"Integrasi Client\",\"description\":\"Membuat dokumen integrasi client\",\"deadline\":\"2026-12-03T23:59:00+07:00\",\"priority\":\"sedang\",\"status\":\"belum_dimulai\",\"progress\":0,\"is_overdue\":false,\"created_at\":\"2026-12-02T20:39:14+07:00\",\"updated_at\":\"2026-12-02T20:39:14+07:00\"}}\";}', 1796305154),
('idempotency:20c916a14ee1e4437a6943c85282b7513663ea86', 'a:3:{s:6:\"status\";i:201;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:195:\"{\"message\":\"Mata kuliah berhasil ditambahkan\",\"data\":{\"id\":10,\"user_id\":1,\"name\":\"Desain UI UX\",\"tasks_count\":0,\"created_at\":\"2026-12-02T20:52:38+07:00\",\"updated_at\":\"2026-12-02T20:52:38+07:00\"}}\";}', 1796305958),
('idempotency:38852a1733df86bdcbbface751f3d241bb2e6e35', 'a:3:{s:6:\"status\";i:201;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:363:\"{\"message\":\"Tugas berhasil ditambahkan\",\"data\":{\"id\":18,\"user_id\":1,\"course_id\":1,\"course\":{\"id\":1,\"name\":\"Basis Data Lanjut\"},\"title\":\"testing\",\"description\":null,\"deadline\":\"2026-12-05T23:59:00+07:00\",\"priority\":\"sedang\",\"status\":\"belum_dimulai\",\"progress\":0,\"is_overdue\":false,\"created_at\":\"2026-12-04T18:47:41+07:00\",\"updated_at\":\"2026-12-04T18:47:41+07:00\"}}\";}', 1796471262),
('idempotency:4727153198163d351de5689e750f41ff40a010b6', 'a:3:{s:6:\"status\";i:200;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:87:\"{\"message\":\"Kode undangan berhasil dibuat\",\"data\":{\"task_id\":2,\"invite_code\":\"JRJFPM\"}}\";}', 1796478357),
('idempotency:4885c63c9f20b632c9b4d4642a662d2d5d2ee9eb', 'a:3:{s:6:\"status\";i:201;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:271:\"{\"message\":\"Sub-tugas berhasil ditambahkan\",\"data\":{\"id\":1,\"task_id\":16,\"assignee_id\":6,\"assignee\":{\"id\":6,\"name\":\"Ohyul\",\"email\":\"ohyul@gmail.com\"},\"title\":\"Membuat dokumen\",\"progress\":0,\"created_at\":\"2026-12-04T20:51:31+07:00\",\"updated_at\":\"2026-12-04T20:51:31+07:00\"}}\";}', 1796478691),
('idempotency:49f44b2859dcd6321e3c071749eef9a41867cd40', 'a:3:{s:6:\"status\";i:200;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:422:\"{\"message\":\"Tugas berhasil diperbarui\",\"data\":{\"id\":16,\"user_id\":1,\"course_id\":9,\"course\":{\"id\":9,\"name\":\"Sistem Web Lanjut\"},\"title\":\"Integrasi Client\",\"description\":\"Membuat dokumen integrasi client dan membuat aplikasi\",\"deadline\":\"2026-12-03T23:59:00+07:00\",\"priority\":\"sedang\",\"status\":\"belum_dimulai\",\"progress\":0,\"is_overdue\":false,\"created_at\":\"2026-12-02T20:39:14+07:00\",\"updated_at\":\"2026-12-02T20:52:24+07:00\"}}\";}', 1796305944),
('idempotency:52c807780dc1468e3bf709357b11c0692f7aa00f', 'a:3:{s:6:\"status\";i:200;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:52:\"{\"message\":\"Sub-tugas berhasil dihapus\",\"data\":null}\";}', 1796478698),
('idempotency:59c59a427aa7c5b549c3375831abb29814d2f55a', 'a:3:{s:6:\"status\";i:200;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:88:\"{\"message\":\"Kode undangan berhasil dibuat\",\"data\":{\"task_id\":16,\"invite_code\":\"ZCHONJ\"}}\";}', 1796478496),
('idempotency:7cc87fdf4ae6fa5f89628cbd91c74e5f6a05d05c', 'a:3:{s:6:\"status\";i:201;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:371:\"{\"message\":\"Tugas berhasil ditambahkan\",\"data\":{\"id\":13,\"user_id\":3,\"course_id\":6,\"course\":{\"id\":6,\"name\":\"Mata Kuliah E2E\"},\"title\":\"Tugas Offline E2E\",\"description\":null,\"deadline\":\"2026-12-03T23:59:00+07:00\",\"priority\":\"sedang\",\"status\":\"belum_dimulai\",\"progress\":0,\"is_overdue\":false,\"created_at\":\"2026-12-02T19:51:51+07:00\",\"updated_at\":\"2026-12-02T19:51:51+07:00\"}}\";}', 1796302311),
('idempotency:b82ef6f527a70c50f99a587cb16fa7f220780d9a', 'a:3:{s:6:\"status\";i:201;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:520:\"{\"message\":\"Pengingat berhasil dikirim\",\"data\":{\"reminder\":{\"id\":1,\"task_id\":16,\"task_title\":\"Integrasi Client\",\"task_deadline\":\"2026-12-03T23:59:00+07:00\",\"sender_id\":1,\"sender_name\":\"Afifatul Ukhrowiyah\",\"recipient_id\":6,\"channel\":\"in_app\",\"message\":\"Halo Ohyul, Afifatul Ukhrowiyah mengingatkan untuk segera menyelesaikan bagianmu pada tugas \\\"Integrasi Client\\\" (Tenggat: 03 Dec 2026, 23:59 WIB, sudah melewati tenggat).\",\"is_read\":false,\"read_at\":null,\"created_at\":\"2026-12-04T20:51:43+07:00\"},\"whatsapp_url\":null}}\";}', 1796478703),
('idempotency:c40df633fa098f080f5dc67f1d7a550bcea4afce', 'a:3:{s:6:\"status\";i:201;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:371:\"{\"message\":\"Tugas berhasil ditambahkan\",\"data\":{\"id\":14,\"user_id\":5,\"course_id\":8,\"course\":{\"id\":8,\"name\":\"Mata Kuliah E2E\"},\"title\":\"Tugas Offline E2E\",\"description\":null,\"deadline\":\"2026-12-03T23:59:00+07:00\",\"priority\":\"sedang\",\"status\":\"belum_dimulai\",\"progress\":0,\"is_overdue\":false,\"created_at\":\"2026-12-02T19:57:21+07:00\",\"updated_at\":\"2026-12-02T19:57:21+07:00\"}}\";}', 1796302641),
('idempotency:d0d86efd83a07cf629e11a0a0a0e3e025b522eba', 'a:3:{s:6:\"status\";i:201;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:421:\"{\"message\":\"Tugas berhasil ditambahkan\",\"data\":{\"id\":17,\"user_id\":1,\"course_id\":10,\"course\":{\"id\":10,\"name\":\"Desain UI UX\"},\"title\":\"Membuat desain website tuntask\",\"description\":\"Membuat desain halaman login dan beranda\",\"deadline\":\"2026-12-03T23:59:00+07:00\",\"priority\":\"sedang\",\"status\":\"belum_dimulai\",\"progress\":0,\"is_overdue\":false,\"created_at\":\"2026-12-02T20:53:16+07:00\",\"updated_at\":\"2026-12-02T20:53:16+07:00\"}}\";}', 1796305996),
('idempotency:df3c24294f4e64810ca8797ab74fc9a0a240d0c9', 'a:3:{s:6:\"status\";i:200;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:625:\"{\"message\":\"Berhasil bergabung ke tugas kelompok\",\"data\":{\"id\":16,\"user_id\":1,\"course_id\":9,\"course\":{\"id\":9,\"name\":\"Sistem Web Lanjut\"},\"title\":\"Integrasi Client\",\"description\":\"Membuat dokumen integrasi client dan membuat aplikasi\",\"deadline\":\"2026-12-03T23:59:00+07:00\",\"priority\":\"sedang\",\"status\":\"belum_dimulai\",\"progress\":0,\"is_overdue\":true,\"my_role\":\"member\",\"members\":[{\"id\":1,\"task_id\":16,\"user_id\":6,\"role\":\"member\",\"user\":{\"id\":6,\"name\":\"Ohyul\",\"email\":\"ohyul@gmail.com\"},\"created_at\":\"2026-12-04T20:50:11+07:00\"}],\"subtasks\":[],\"created_at\":\"2026-12-02T20:39:14+07:00\",\"updated_at\":\"2026-12-04T20:48:16+07:00\"}}\";}', 1796478611),
('idempotency:e3466c85d3fe6853fb9bbe9a8f15edb80c583aec', 'a:3:{s:6:\"status\";i:201;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:199:\"{\"message\":\"Mata kuliah berhasil ditambahkan\",\"data\":{\"id\":9,\"user_id\":1,\"name\":\"Sistem Web Lanjut\",\"tasks_count\":0,\"created_at\":\"2026-12-02T20:38:37+07:00\",\"updated_at\":\"2026-12-02T20:38:37+07:00\"}}\";}', 1796305117),
('idempotency:fe3be660c575f640e0f8371840265151bf5e86f0', 'a:3:{s:6:\"status\";i:201;s:12:\"content_type\";s:16:\"application/json\";s:4:\"body\";s:371:\"{\"message\":\"Tugas berhasil ditambahkan\",\"data\":{\"id\":15,\"user_id\":5,\"course_id\":8,\"course\":{\"id\":8,\"name\":\"Mata Kuliah E2E\"},\"title\":\"Tugas Offline E2E\",\"description\":null,\"deadline\":\"2026-12-03T23:59:00+07:00\",\"priority\":\"sedang\",\"status\":\"belum_dimulai\",\"progress\":0,\"is_overdue\":false,\"created_at\":\"2026-12-02T19:57:24+07:00\",\"updated_at\":\"2026-12-02T19:57:24+07:00\"}}\";}', 1796302644);

-- --------------------------------------------------------

--
-- Table structure for table `cache_locks`
--

CREATE TABLE `cache_locks` (
  `key` varchar(255) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `courses`
--

CREATE TABLE `courses` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `courses`
--

INSERT INTO `courses` (`id`, `user_id`, `name`, `created_at`, `updated_at`) VALUES
(1, 1, 'Basis Data Lanjut', '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(2, 1, 'Rekayasa Perangkat Lunak', '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(3, 1, 'Pemrograman Web', '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(4, 1, 'Jaringan Komputer', '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(5, 1, 'Kecerdasan Buatan', '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(9, 1, 'Sistem Web Lanjut', '2026-12-02 13:38:37', '2026-12-02 13:38:37'),
(10, 1, 'Desain UI UX', '2026-12-02 13:52:38', '2026-12-02 13:52:38');

-- --------------------------------------------------------

--
-- Table structure for table `failed_jobs`
--

CREATE TABLE `failed_jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `uuid` varchar(255) NOT NULL,
  `connection` text NOT NULL,
  `queue` text NOT NULL,
  `payload` longtext NOT NULL,
  `exception` longtext NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `jobs`
--

CREATE TABLE `jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `queue` varchar(255) NOT NULL,
  `payload` longtext NOT NULL,
  `attempts` tinyint(3) UNSIGNED NOT NULL,
  `reserved_at` int(10) UNSIGNED DEFAULT NULL,
  `available_at` int(10) UNSIGNED NOT NULL,
  `created_at` int(10) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `job_batches`
--

CREATE TABLE `job_batches` (
  `id` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` longtext NOT NULL,
  `options` mediumtext DEFAULT NULL,
  `cancelled_at` int(11) DEFAULT NULL,
  `created_at` int(11) NOT NULL,
  `finished_at` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `migrations`
--

CREATE TABLE `migrations` (
  `id` int(10) UNSIGNED NOT NULL,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `migrations`
--

INSERT INTO `migrations` (`id`, `migration`, `batch`) VALUES
(1, '0001_01_01_000000_create_users_table', 1),
(2, '0001_01_01_000001_create_cache_table', 1),
(3, '0001_01_01_000002_create_jobs_table', 1),
(4, '2026_11_28_000001_create_courses_table', 1),
(5, '2026_11_28_000002_create_tasks_table', 1),
(6, '2026_11_28_115010_create_personal_access_tokens_table', 1),
(7, '2026_12_04_000001_add_gamification_columns_to_users_table', 2),
(8, '2026_12_04_000002_create_xp_logs_table', 2),
(9, '2026_12_04_000003_add_invite_code_to_tasks_and_create_collaboration_tables', 2),
(10, '2026_12_04_000004_create_reminders_table', 2);

-- --------------------------------------------------------

--
-- Table structure for table `password_reset_tokens`
--

CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `personal_access_tokens`
--

CREATE TABLE `personal_access_tokens` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tokenable_type` varchar(255) NOT NULL,
  `tokenable_id` bigint(20) UNSIGNED NOT NULL,
  `name` text NOT NULL,
  `token` varchar(64) NOT NULL,
  `abilities` text DEFAULT NULL,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `personal_access_tokens`
--

INSERT INTO `personal_access_tokens` (`id`, `tokenable_type`, `tokenable_id`, `name`, `token`, `abilities`, `last_used_at`, `expires_at`, `created_at`, `updated_at`) VALUES
(1, 'App\\Models\\User', 1, 'tuntask-web', '2dc5ee1091160d8b3fd2d0c5e8a695463846a91f23a4e9dd88dd8279812ee912', '[\"*\"]', '2026-11-28 14:07:41', NULL, '2026-11-28 14:07:40', '2026-11-28 14:07:41'),
(3, 'App\\Models\\User', 3, 'tuntask-web', 'dcfc0a595cb0558f53ff362dd99b68e532e00c439b9759be81c77583232d0a09', '[\"*\"]', '2026-12-02 12:51:59', NULL, '2026-12-02 12:51:28', '2026-12-02 12:51:59'),
(4, 'App\\Models\\User', 3, 'tuntask-web', '701df15ae409e1b7a3087de1bb7804ac33f477c88a8d28219c8efc9b3664cdbd', '[\"*\"]', '2026-12-02 12:51:38', NULL, '2026-12-02 12:51:35', '2026-12-02 12:51:38'),
(5, 'App\\Models\\User', 3, 'tuntask-web', 'b327c959c1c3dea9b2b4a2b3bcb7801604215c7c791fed99811b5eeaaa0279bc', '[\"*\"]', '2026-12-02 12:51:41', NULL, '2026-12-02 12:51:39', '2026-12-02 12:51:41'),
(6, 'App\\Models\\User', 3, 'tuntask-web', '628b88cd429d7058e0a067c47c82d9cb7ccd754e8e7bc93e5755ead6380bf767', '[\"*\"]', '2026-12-02 12:51:44', NULL, '2026-12-02 12:51:43', '2026-12-02 12:51:44'),
(7, 'App\\Models\\User', 3, 'tuntask-web', '278d121f2ec6fb0acc0557e45a6b42a1971d484a5877cb09e6bb0a2ee383d49e', '[\"*\"]', '2026-12-02 12:51:47', NULL, '2026-12-02 12:51:46', '2026-12-02 12:51:47'),
(8, 'App\\Models\\User', 3, 'tuntask-web', 'a2540fe800159546f2aff65dcae46528cf59c4719d3da2cb95f81aa7c756d66f', '[\"*\"]', '2026-12-02 12:51:52', NULL, '2026-12-02 12:51:49', '2026-12-02 12:51:52'),
(9, 'App\\Models\\User', 3, 'tuntask-web', '5609097ccacb899b94e6013a5d5f476f5d6ab19cfb4a24e67e1e159a29581385', '[\"*\"]', '2026-12-02 12:51:55', NULL, '2026-12-02 12:51:54', '2026-12-02 12:51:55'),
(10, 'App\\Models\\User', 4, 'tuntask-web', 'cc513045e7726936771cc5e6bfe242d6e0b459b0a67938e9db3deacf095b0c87', '[\"*\"]', '2026-12-02 12:53:13', NULL, '2026-12-02 12:52:53', '2026-12-02 12:53:13'),
(11, 'App\\Models\\User', 4, 'tuntask-web', '78713486e786d3c9a58ec729ee0a36d79261bb44620e15cf6e15377a05eadaf7', '[\"*\"]', '2026-12-02 12:52:58', NULL, '2026-12-02 12:52:55', '2026-12-02 12:52:58'),
(12, 'App\\Models\\User', 4, 'tuntask-web', '960d37094bab70f904c21b44cf6417a170c6291e3b2bb401a12fb03694d85086', '[\"*\"]', '2026-12-02 12:53:02', NULL, '2026-12-02 12:53:00', '2026-12-02 12:53:02'),
(13, 'App\\Models\\User', 4, 'tuntask-web', '66e6f36354ec26881ae696214d836aaff0091df68be368be31b1595938f15659', '[\"*\"]', '2026-12-02 12:53:05', NULL, '2026-12-02 12:53:04', '2026-12-02 12:53:05'),
(14, 'App\\Models\\User', 4, 'tuntask-web', '2aa05740666ff77fb668c825c4f30cd33e25cd725502e5a7eff1feba2788010a', '[\"*\"]', '2026-12-02 12:53:08', NULL, '2026-12-02 12:53:06', '2026-12-02 12:53:08'),
(15, 'App\\Models\\User', 5, 'tuntask-web', 'cf65e3356d384c88cad73c26d6341a448eed28d6272a17003333dae6122d3827', '[\"*\"]', '2026-12-02 12:57:34', NULL, '2026-12-02 12:56:58', '2026-12-02 12:57:34'),
(16, 'App\\Models\\User', 5, 'tuntask-web', 'e6e3382e40144682c8098abd58dfa567363589b8ed35bb88aac2776ce93c579a', '[\"*\"]', '2026-12-02 12:57:07', NULL, '2026-12-02 12:57:04', '2026-12-02 12:57:07'),
(17, 'App\\Models\\User', 5, 'tuntask-web', '528e377e56903c769330242640b66be0817629b736e0bdf057e6282ac03f5dab', '[\"*\"]', '2026-12-02 12:57:11', NULL, '2026-12-02 12:57:09', '2026-12-02 12:57:11'),
(18, 'App\\Models\\User', 5, 'tuntask-web', '2dcec3c0390ebf4efd9fcc4d89d53c609e45719c275352809b3fa9f56cc64e46', '[\"*\"]', '2026-12-02 12:57:14', NULL, '2026-12-02 12:57:12', '2026-12-02 12:57:14'),
(19, 'App\\Models\\User', 5, 'tuntask-web', '68930617a3d77a39c2f0be3e73dbf032b7c7d76c1468f1d00ea0b01fea165d50', '[\"*\"]', '2026-12-02 12:57:17', NULL, '2026-12-02 12:57:15', '2026-12-02 12:57:17'),
(20, 'App\\Models\\User', 5, 'tuntask-web', '437cf07aad2ec9b5078714e1c3a3440cfeace196225aa5443e70c37373161892', '[\"*\"]', '2026-12-02 12:57:21', NULL, '2026-12-02 12:57:19', '2026-12-02 12:57:21'),
(21, 'App\\Models\\User', 5, 'tuntask-web', 'a42faa863273863f16acc6996435faccf654c4b4a17570fcfc4957044a7c2123', '[\"*\"]', '2026-12-02 12:57:26', NULL, '2026-12-02 12:57:23', '2026-12-02 12:57:26'),
(22, 'App\\Models\\User', 5, 'tuntask-web', '9b4afc4ff76c13fc86fc0ea3ac4aed07528eca71f627cf9d922f6475ef74840a', '[\"*\"]', '2026-12-02 12:57:28', NULL, '2026-12-02 12:57:27', '2026-12-02 12:57:28'),
(23, 'App\\Models\\User', 5, 'tuntask-web', '2795c85d3a5aeb5ee6c2f767142f8751010d26ccbf341454b78c2705603caca4', '[\"*\"]', '2026-12-02 12:57:33', NULL, '2026-12-02 12:57:31', '2026-12-02 12:57:33'),
(26, 'App\\Models\\User', 1, 'tuntask-web', '305d092fab35e4efa400ab85148563401d797a0f36d702c8919b5a3132caa93a', '[\"*\"]', '2026-12-02 13:53:17', NULL, '2026-12-02 13:51:36', '2026-12-02 13:53:17'),
(33, 'App\\Models\\User', 1, 'tuntask-web', 'e34adb4c900e6a03bac7d2cdd0c29d534ae50777d7d4087d72ac145fc760a9af', '[\"*\"]', '2026-12-04 14:13:22', NULL, '2026-12-04 14:13:06', '2026-12-04 14:13:22');

-- --------------------------------------------------------

--
-- Table structure for table `reminders`
--

CREATE TABLE `reminders` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `task_id` bigint(20) UNSIGNED NOT NULL,
  `sender_id` bigint(20) UNSIGNED NOT NULL,
  `recipient_id` bigint(20) UNSIGNED NOT NULL,
  `channel` enum('in_app','email','whatsapp') NOT NULL DEFAULT 'in_app',
  `message` text NOT NULL,
  `read_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `reminders`
--

INSERT INTO `reminders` (`id`, `task_id`, `sender_id`, `recipient_id`, `channel`, `message`, `read_at`, `created_at`, `updated_at`) VALUES
(1, 16, 1, 6, 'in_app', 'Halo Ohyul, Afifatul Ukhrowiyah mengingatkan untuk segera menyelesaikan bagianmu pada tugas \"Integrasi Client\" (Tenggat: 03 Dec 2026, 23:59 WIB, sudah melewati tenggat).', NULL, '2026-12-04 13:51:43', '2026-12-04 13:51:43');

-- --------------------------------------------------------

--
-- Table structure for table `sessions`
--

CREATE TABLE `sessions` (
  `id` varchar(255) NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `sessions`
--

INSERT INTO `sessions` (`id`, `user_id`, `ip_address`, `user_agent`, `payload`, `last_activity`) VALUES
('CxL1QJ3pufm7nxSRDTEZ0VHdy7ZdiPb2uz5Ivl4r', NULL, '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', 'YTozOntzOjY6Il90b2tlbiI7czo0MDoibjlmT3FWNW9DNXJab3haWTlISzZ4M0daV1JmNU5NN0l6WGZWbGV1bSI7czo5OiJfcHJldmlvdXMiO2E6MTp7czozOiJ1cmwiO3M6MjE6Imh0dHA6Ly8xMjcuMC4wLjE6ODAwMCI7fXM6NjoiX2ZsYXNoIjthOjI6e3M6Mzoib2xkIjthOjA6e31zOjM6Im5ldyI7YTowOnt9fX0=', 1796393577);

-- --------------------------------------------------------

--
-- Table structure for table `subtasks`
--

CREATE TABLE `subtasks` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `task_id` bigint(20) UNSIGNED NOT NULL,
  `assignee_id` bigint(20) UNSIGNED DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `progress` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `subtasks`
--

INSERT INTO `subtasks` (`id`, `task_id`, `assignee_id`, `title`, `progress`, `created_at`, `updated_at`) VALUES
(2, 16, 6, 'Membuat dokumen', 75, '2026-12-04 13:51:32', '2026-12-04 13:52:27');

-- --------------------------------------------------------

--
-- Table structure for table `tasks`
--

CREATE TABLE `tasks` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `course_id` bigint(20) UNSIGNED NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `deadline` datetime NOT NULL,
  `priority` enum('rendah','sedang','tinggi') NOT NULL,
  `status` enum('belum_dimulai','sedang_dikerjakan','selesai') NOT NULL DEFAULT 'belum_dimulai',
  `progress` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `invite_code` varchar(6) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tasks`
--

INSERT INTO `tasks` (`id`, `user_id`, `course_id`, `title`, `description`, `deadline`, `priority`, `status`, `progress`, `invite_code`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 'Perancangan ERD & Normalisasi 3NF', 'Menyusun diagram relasi antar entitas dan normalisasi tabel hingga bentuk normal ketiga.', '2026-11-26 23:59:00', 'tinggi', 'belum_dimulai', 0, NULL, '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(2, 1, 2, 'Revisi Dokumen SRS & Use Case', 'Melengkapi matriks keterlacakan kebutuhan fungsional dan nonfungsional.', '2026-11-27 17:00:00', 'tinggi', 'sedang_dikerjakan', 65, 'JRJFPM', '2026-11-28 14:07:26', '2026-12-04 13:45:57'),
(3, 1, 3, 'Implementasi REST API & Token Sanctum', 'Membangun endpoint autentikasi, mata kuliah, dan tugas dengan validasi FormRequest.', '2026-11-29 02:07:26', 'tinggi', 'sedang_dikerjakan', 50, NULL, '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(4, 1, 4, 'Simulasi Subnetting VLAN Antar Ruang', 'Konfigurasi pembagian segmen jaringan lokal antar laboratorium menggunakan simulator.', '2026-11-29 21:00:00', 'sedang', 'belum_dimulai', 0, NULL, '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(5, 1, 5, 'Laporan Praktikum Algoritma Pencarian A*', 'Evaluasi fungsi heuristik Manhattan dan Euclidean pada pencarian jalur terpendek.', '2026-11-30 23:59:00', 'sedang', 'sedang_dikerjakan', 75, NULL, '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(6, 1, 1, 'Optimasi Indeks & Query Execution Plan', 'Analisis EXPLAIN pada query gabungan untuk mempercepat waktu respons.', '2026-12-01 19:00:00', 'tinggi', 'belum_dimulai', 0, NULL, '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(7, 1, 3, 'Desain Antarmuka Kanban Responsif', 'Membuat papan Kanban tiga kolom dan laci detail tugas yang nyaman di desktop maupun ponsel.', '2026-12-02 23:59:00', 'sedang', 'sedang_dikerjakan', 40, NULL, '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(8, 1, 4, 'Rangkuman Protokol Routing OSPF & BGP', 'Membuat ringkasan perbandingan tabel routing dinamis pada skala kampus dan ISP.', '2026-12-04 16:00:00', 'rendah', 'belum_dimulai', 0, NULL, '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(9, 1, 5, 'Klasifikasi Dataset Mahasiswa dengan Decision Tree', 'Melatih model pohon keputusan dan menghitung akurasi menggunakan confusion matrix.', '2026-12-06 23:59:00', 'rendah', 'sedang_dikerjakan', 25, NULL, '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(10, 1, 2, 'Presentasi Studi Kasus Manajemen Waktu', 'Menyusun salindia presentasi kelompok terkait solusi pencatatan tugas kuliah terpusat.', '2026-11-25 20:00:00', 'tinggi', 'selesai', 100, NULL, '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(11, 1, 3, 'Inisialisasi Repositori & Struktur Proyek', 'Menyiapkan struktur direktori Laravel dan konvensi kode tim.', '2026-11-23 15:00:00', 'rendah', 'selesai', 100, NULL, '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(12, 1, 1, 'Latihan Stored Procedure & Trigger', 'Membuat trigger audit perubahan stok dan prosedur tersimpan di MySQL.', '2026-11-24 18:00:00', 'sedang', 'selesai', 100, NULL, '2026-11-28 14:07:26', '2026-11-28 14:07:26'),
(16, 1, 9, 'Integrasi Client', 'Membuat dokumen integrasi client dan membuat aplikasi', '2026-12-03 23:59:00', 'sedang', 'sedang_dikerjakan', 75, 'ZCHONJ', '2026-12-02 13:39:14', '2026-12-04 13:52:27'),
(17, 1, 10, 'Membuat desain website tuntask', 'Membuat desain halaman login dan beranda', '2026-12-03 23:59:00', 'sedang', 'belum_dimulai', 0, NULL, '2026-12-02 13:53:16', '2026-12-02 13:53:16'),
(18, 1, 1, 'testing', NULL, '2026-12-05 23:59:00', 'sedang', 'belum_dimulai', 0, NULL, '2026-12-04 11:47:41', '2026-12-04 11:47:41');

-- --------------------------------------------------------

--
-- Table structure for table `task_members`
--

CREATE TABLE `task_members` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `task_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `role` enum('owner','member') NOT NULL DEFAULT 'member',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `task_members`
--

INSERT INTO `task_members` (`id`, `task_id`, `user_id`, `role`, `created_at`, `updated_at`) VALUES
(1, 16, 6, 'member', '2026-12-04 13:50:11', '2026-12-04 13:50:11');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `xp` bigint(20) UNSIGNED NOT NULL DEFAULT 0,
  `current_streak` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `longest_streak` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `last_productive_date` date DEFAULT NULL,
  `remember_token` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `email_verified_at`, `password`, `xp`, `current_streak`, `longest_streak`, `last_productive_date`, `remember_token`, `created_at`, `updated_at`) VALUES
(1, 'Afifatul Ukhrowiyah', 'demo@tuntask.test', NULL, '$2y$12$5YNa6qClkbIByA9/dvhse.g8G5ZdVk/bke.dQnULECH7I9.u8Wwvm', 0, 0, 0, NULL, NULL, '2026-11-28 14:07:26', '2026-12-03 14:16:57'),
(2, 'Bunga', 'bunga@gmail.com', NULL, '$2y$12$1YWDKRwCGZDpZINaEBPCO.e4YXCtiHZv070Lj4sJx2ZU4m4MU7ZBK', 0, 0, 0, NULL, NULL, '2026-12-02 12:14:45', '2026-12-02 12:14:45'),
(3, 'E2E Test User', 'e2e_1796215887752_ij14r@tuntask.test', NULL, '$2y$12$CAjPi5X20acv5/VDwzmJQ.68w2/FgpwakLbwKgrbjQRbYfUDV3rrK', 0, 0, 0, NULL, NULL, '2026-12-02 12:51:28', '2026-12-02 12:51:28'),
(4, 'E2E Test User', 'e2e_1796215972677_na8yl@tuntask.test', NULL, '$2y$12$KrOQ6CI6svq00on3LpoEXe1qz41xq9yvMHy0TINDVXeY2go4XhJg2', 0, 0, 0, NULL, NULL, '2026-12-02 12:52:53', '2026-12-02 12:52:53'),
(5, 'E2E Test User', 'e2e_1796216217310_qb52t@tuntask.test', NULL, '$2y$12$isRTAPeBgOS7ZFX.OKINOecD.VSRslf.WroTaO4po60dBOEm9iPrC', 0, 0, 0, NULL, NULL, '2026-12-02 12:56:57', '2026-12-02 12:56:57'),
(6, 'Ohyul', 'ohyul@gmail.com', NULL, '$2y$12$L/BwsZY20sI70EHpT3Z/U.rg5ytQhnoGnk2sz5gI49dVUd7nlOsMm', 5, 1, 1, '2026-12-04', NULL, '2026-12-04 13:49:56', '2026-12-04 13:52:27');

-- --------------------------------------------------------

--
-- Table structure for table `xp_logs`
--

CREATE TABLE `xp_logs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `task_id` bigint(20) UNSIGNED DEFAULT NULL,
  `action_type` enum('task_completed','progress_update','task_created') NOT NULL,
  `xp_amount` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `logged_date` date NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `xp_logs`
--

INSERT INTO `xp_logs` (`id`, `user_id`, `task_id`, `action_type`, `xp_amount`, `logged_date`, `created_at`, `updated_at`) VALUES
(1, 6, 16, 'progress_update', 5, '2026-12-04', '2026-12-04 13:52:27', '2026-12-04 13:52:27');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `cache`
--
ALTER TABLE `cache`
  ADD PRIMARY KEY (`key`);

--
-- Indexes for table `cache_locks`
--
ALTER TABLE `cache_locks`
  ADD PRIMARY KEY (`key`);

--
-- Indexes for table `courses`
--
ALTER TABLE `courses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `courses_user_id_name_index` (`user_id`,`name`);

--
-- Indexes for table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`);

--
-- Indexes for table `jobs`
--
ALTER TABLE `jobs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `jobs_queue_index` (`queue`);

--
-- Indexes for table `job_batches`
--
ALTER TABLE `job_batches`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `migrations`
--
ALTER TABLE `migrations`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD PRIMARY KEY (`email`);

--
-- Indexes for table `personal_access_tokens`
--
ALTER TABLE `personal_access_tokens`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  ADD KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`),
  ADD KEY `personal_access_tokens_expires_at_index` (`expires_at`);

--
-- Indexes for table `reminders`
--
ALTER TABLE `reminders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `reminders_sender_id_foreign` (`sender_id`),
  ADD KEY `reminders_recipient_id_read_at_index` (`recipient_id`,`read_at`),
  ADD KEY `reminders_task_id_recipient_id_created_at_index` (`task_id`,`recipient_id`,`created_at`);

--
-- Indexes for table `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `sessions_user_id_index` (`user_id`),
  ADD KEY `sessions_last_activity_index` (`last_activity`);

--
-- Indexes for table `subtasks`
--
ALTER TABLE `subtasks`
  ADD PRIMARY KEY (`id`),
  ADD KEY `subtasks_assignee_id_foreign` (`assignee_id`),
  ADD KEY `subtasks_task_id_assignee_id_index` (`task_id`,`assignee_id`);

--
-- Indexes for table `tasks`
--
ALTER TABLE `tasks`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `tasks_invite_code_unique` (`invite_code`),
  ADD KEY `tasks_course_id_foreign` (`course_id`),
  ADD KEY `tasks_user_id_status_index` (`user_id`,`status`),
  ADD KEY `tasks_user_id_deadline_index` (`user_id`,`deadline`),
  ADD KEY `tasks_user_id_course_id_index` (`user_id`,`course_id`),
  ADD KEY `tasks_user_id_priority_index` (`user_id`,`priority`);

--
-- Indexes for table `task_members`
--
ALTER TABLE `task_members`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `task_members_task_id_user_id_unique` (`task_id`,`user_id`),
  ADD KEY `task_members_user_id_role_index` (`user_id`,`role`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_email_unique` (`email`);

--
-- Indexes for table `xp_logs`
--
ALTER TABLE `xp_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `xp_logs_task_id_foreign` (`task_id`),
  ADD KEY `xp_logs_user_id_action_type_logged_date_index` (`user_id`,`action_type`,`logged_date`),
  ADD KEY `xp_logs_user_id_task_id_action_type_index` (`user_id`,`task_id`,`action_type`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `courses`
--
ALTER TABLE `courses`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `jobs`
--
ALTER TABLE `jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `migrations`
--
ALTER TABLE `migrations`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `personal_access_tokens`
--
ALTER TABLE `personal_access_tokens`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=34;

--
-- AUTO_INCREMENT for table `reminders`
--
ALTER TABLE `reminders`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `subtasks`
--
ALTER TABLE `subtasks`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `tasks`
--
ALTER TABLE `tasks`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT for table `task_members`
--
ALTER TABLE `task_members`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `xp_logs`
--
ALTER TABLE `xp_logs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `courses`
--
ALTER TABLE `courses`
  ADD CONSTRAINT `courses_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `reminders`
--
ALTER TABLE `reminders`
  ADD CONSTRAINT `reminders_recipient_id_foreign` FOREIGN KEY (`recipient_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `reminders_sender_id_foreign` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `reminders_task_id_foreign` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `subtasks`
--
ALTER TABLE `subtasks`
  ADD CONSTRAINT `subtasks_assignee_id_foreign` FOREIGN KEY (`assignee_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `subtasks_task_id_foreign` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `tasks`
--
ALTER TABLE `tasks`
  ADD CONSTRAINT `tasks_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `tasks_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `task_members`
--
ALTER TABLE `task_members`
  ADD CONSTRAINT `task_members_task_id_foreign` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `task_members_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `xp_logs`
--
ALTER TABLE `xp_logs`
  ADD CONSTRAINT `xp_logs_task_id_foreign` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `xp_logs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
