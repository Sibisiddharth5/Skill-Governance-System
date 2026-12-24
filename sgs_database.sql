-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 04, 2026 at 03:41 PM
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
-- Database: `sgs_database`
--

-- --------------------------------------------------------

--
-- Table structure for table `assets`
--

CREATE TABLE `assets` (
  `id` varchar(36) NOT NULL,
  `asset_tag` varchar(50) NOT NULL,
  `name` varchar(255) NOT NULL,
  `category_id` varchar(36) NOT NULL,
  `brand` varchar(100) DEFAULT NULL,
  `model` varchar(100) DEFAULT NULL,
  `serial_number` varchar(100) NOT NULL,
  `purchase_date` date DEFAULT NULL,
  `purchase_cost` decimal(10,2) DEFAULT NULL,
  `warranty_expiry` date DEFAULT NULL,
  `condition` enum('new','excellent','good','fair','poor','damaged') NOT NULL,
  `status` enum('available','assigned','in_service','maintenance','damaged','lost','retired') NOT NULL,
  `assigned_to` varchar(36) DEFAULT NULL,
  `assigned_at` datetime DEFAULT NULL,
  `department` varchar(100) DEFAULT NULL,
  `team` varchar(100) DEFAULT NULL,
  `vendor` varchar(150) DEFAULT NULL,
  `invoice_number` varchar(100) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `assets`
--

INSERT INTO `assets` (`id`, `asset_tag`, `name`, `category_id`, `brand`, `model`, `serial_number`, `purchase_date`, `purchase_cost`, `warranty_expiry`, `condition`, `status`, `assigned_to`, `assigned_at`, `department`, `team`, `vendor`, `invoice_number`, `notes`, `created_at`, `updated_at`) VALUES
('83f45818-ab16-401b-ba99-90fd473df1e9', 'AST-0002', 'Dell Latitude 5440 - Core Ultra 7', '0355b94e-89cb-4408-bc1d-847415e00159', 'Dell', 'Latitude 5440', 'DELL-LAT-789012', NULL, NULL, NULL, 'good', 'assigned', 'b761dab5-2551-4550-8b96-bbb944b4200f', '2026-11-23 17:18:04', 'AI', 'AI', NULL, NULL, 'Brand new replacement laptop', '2026-11-23 17:04:03', '2026-11-23 17:18:04'),
('848fb372-9369-4f6b-b97a-a128c349746f', 'AST-0001', 'Lenovo ThinkPad - Ultra 5', '0355b94e-89cb-4408-bc1d-847415e00159', 'Lenovo', 'ThinkPad Ultra 5', 'LNVO-THK-892301', '2024-07-31', NULL, '2030-07-31', 'fair', 'assigned', '9633ec5d-c723-4088-afb4-0c194c0adb67', '2026-11-23 17:18:34', 'AI', 'Tech', NULL, NULL, 'Sample company laptop ready for allocation', '2026-11-23 16:53:38', '2026-11-23 17:18:34');

-- --------------------------------------------------------

--
-- Table structure for table `asset_assignments`
--

CREATE TABLE `asset_assignments` (
  `id` varchar(36) NOT NULL,
  `asset_id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `assigned_by` varchar(36) DEFAULT NULL,
  `assigned_at` datetime NOT NULL DEFAULT current_timestamp(),
  `returned_at` datetime DEFAULT NULL,
  `return_condition` varchar(50) DEFAULT NULL,
  `return_notes` text DEFAULT NULL,
  `status` enum('active','returned','exchanged') NOT NULL,
  `assignment_type` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `asset_assignments`
--

INSERT INTO `asset_assignments` (`id`, `asset_id`, `user_id`, `assigned_by`, `assigned_at`, `returned_at`, `return_condition`, `return_notes`, `status`, `assignment_type`) VALUES
('40996306-9496-4cae-9c26-5bfc97024b78', '848fb372-9369-4f6b-b97a-a128c349746f', 'b761dab5-2551-4550-8b96-bbb944b4200f', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-23 17:17:47', '2026-11-23 17:18:34', NULL, 'Reassigned to Dhanush R B by admin', 'returned', 'reassigned'),
('4d08e58b-429f-4db3-97cc-db188e81a6f7', '848fb372-9369-4f6b-b97a-a128c349746f', '9633ec5d-c723-4088-afb4-0c194c0adb67', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-23 17:18:34', NULL, NULL, NULL, 'active', 'reassigned'),
('60bac3f7-b79d-40b9-a93c-be73c54d8f6b', '848fb372-9369-4f6b-b97a-a128c349746f', '9633ec5d-c723-4088-afb4-0c194c0adb67', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-23 17:17:20', '2026-11-23 17:17:47', NULL, 'Reassigned to Sibi by admin', 'returned', 'initial'),
('7272f4cb-a9ef-4fa1-9b53-11791a0633c0', '83f45818-ab16-401b-ba99-90fd473df1e9', 'b761dab5-2551-4550-8b96-bbb944b4200f', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-23 17:18:04', NULL, NULL, NULL, 'active', 'initial');

-- --------------------------------------------------------

--
-- Table structure for table `asset_categories`
--

CREATE TABLE `asset_categories` (
  `id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `asset_categories`
--

INSERT INTO `asset_categories` (`id`, `name`, `description`, `created_at`) VALUES
('0355b94e-89cb-4408-bc1d-847415e00159', 'Laptop', 'Portable computers and notebooks for employees and interns', '2026-11-23 16:53:37'),
('603a1f28-d294-4892-993c-acd8d5d24e3c', 'Monitor', 'External display screens and monitors', '2026-11-23 16:53:37'),
('693b5e4c-3895-414e-b0c6-3ad8020f9c63', 'Accessories', 'Keyboards, mice, chargers, adapters, docks, headsets', '2026-11-23 16:53:37'),
('6c00c207-f100-4fe9-820b-975e59337614', 'Peripherals', 'Webcams, microphones, external hard drives, printers', '2026-11-23 16:53:37'),
('ce789459-8802-435c-8e92-1f07e8a5cf40', 'Desktop', 'Workstation and desktop PC units', '2026-11-23 16:53:37');

-- --------------------------------------------------------

--
-- Table structure for table `asset_logs`
--

CREATE TABLE `asset_logs` (
  `id` varchar(36) NOT NULL,
  `asset_id` varchar(36) NOT NULL,
  `action` varchar(100) NOT NULL,
  `actor_id` varchar(36) DEFAULT NULL,
  `from_user_id` varchar(36) DEFAULT NULL,
  `to_user_id` varchar(36) DEFAULT NULL,
  `request_id` varchar(36) DEFAULT NULL,
  `details` text DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `asset_logs`
--

INSERT INTO `asset_logs` (`id`, `asset_id`, `action`, `actor_id`, `from_user_id`, `to_user_id`, `request_id`, `details`, `created_at`) VALUES
('5f177266-518f-4a49-ac89-8f438ceea915', '848fb372-9369-4f6b-b97a-a128c349746f', 'REASSIGNED', '85870daa-273e-49bf-a92d-05dc484317d0', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'b761dab5-2551-4550-8b96-bbb944b4200f', NULL, 'Asset AST-0001 assigned to Sibi (sibi@kambaa.in)', '2026-11-23 17:17:47'),
('7e9f8969-cde1-4d71-9d97-3b9bbdccc741', '848fb372-9369-4f6b-b97a-a128c349746f', 'ASSIGNED', '85870daa-273e-49bf-a92d-05dc484317d0', NULL, '9633ec5d-c723-4088-afb4-0c194c0adb67', NULL, 'Asset AST-0001 assigned to Dhanush R B (dhanush.rb@kambaa.in)', '2026-11-23 17:17:20'),
('8a583f27-9c66-420f-9c59-e196df516d27', '83f45818-ab16-401b-ba99-90fd473df1e9', 'RECEIPT_ACKNOWLEDGED', 'b761dab5-2551-4550-8b96-bbb944b4200f', NULL, NULL, 'fe8d232a-2d4b-4a96-9f8f-8403943d0b6c', 'Employee Sibi acknowledged physical receipt of asset', '2026-11-23 17:18:16'),
('8f53ebc4-d87a-4e3d-8a06-1574d7cbfa95', '83f45818-ab16-401b-ba99-90fd473df1e9', 'ALLOCATED_FOR_REQUEST', '85870daa-273e-49bf-a92d-05dc484317d0', NULL, 'b761dab5-2551-4550-8b96-bbb944b4200f', 'fe8d232a-2d4b-4a96-9f8f-8403943d0b6c', 'Asset AST-0002 allocated for request REQ-1001', '2026-11-23 17:18:04'),
('e1d880e8-7ec8-4c6f-a4c6-fddbc131dd58', '848fb372-9369-4f6b-b97a-a128c349746f', 'REASSIGNED', '85870daa-273e-49bf-a92d-05dc484317d0', 'b761dab5-2551-4550-8b96-bbb944b4200f', '9633ec5d-c723-4088-afb4-0c194c0adb67', NULL, 'Asset AST-0001 assigned to Dhanush R B (dhanush.rb@kambaa.in)', '2026-11-23 17:18:34');

-- --------------------------------------------------------

--
-- Table structure for table `asset_requests`
--

CREATE TABLE `asset_requests` (
  `id` varchar(36) NOT NULL,
  `request_number` varchar(50) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `submitted_by` varchar(36) NOT NULL,
  `request_type` enum('new_asset','laptop_exchange','replacement','return_asset','repair_damage') NOT NULL,
  `category_id` varchar(36) DEFAULT NULL,
  `asset_id` varchar(36) DEFAULT NULL,
  `replacement_asset_id` varchar(36) DEFAULT NULL,
  `reason` text NOT NULL,
  `priority` varchar(20) NOT NULL,
  `status` enum('pending','manager_approved','approved','rejected','allocated','acknowledged','completed','cancelled') NOT NULL,
  `admin_notes` text DEFAULT NULL,
  `rejection_reason` text DEFAULT NULL,
  `manager_recommendation` text DEFAULT NULL,
  `reviewed_by` varchar(36) DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `acknowledged_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `asset_requests`
--

INSERT INTO `asset_requests` (`id`, `request_number`, `user_id`, `submitted_by`, `request_type`, `category_id`, `asset_id`, `replacement_asset_id`, `reason`, `priority`, `status`, `admin_notes`, `rejection_reason`, `manager_recommendation`, `reviewed_by`, `reviewed_at`, `acknowledged_at`, `created_at`, `updated_at`) VALUES
('fe8d232a-2d4b-4a96-9f8f-8403943d0b6c', 'REQ-1001', 'b761dab5-2551-4550-8b96-bbb944b4200f', 'b761dab5-2551-4550-8b96-bbb944b4200f', 'new_asset', '693b5e4c-3895-414e-b0c6-3ad8020f9c63', '83f45818-ab16-401b-ba99-90fd473df1e9', NULL, 'samplle', 'medium', 'completed', NULL, NULL, NULL, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-23 17:18:04', '2026-11-23 17:18:16', '2026-11-23 17:05:27', '2026-11-23 17:18:16');

-- --------------------------------------------------------

--
-- Table structure for table `assignments`
--

CREATE TABLE `assignments` (
  `id` char(36) NOT NULL,
  `course_id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `assigned_by` char(36) DEFAULT NULL,
  `deadline` date NOT NULL,
  `status` enum('assigned','in_progress','submitted','approved','rejected','overdue','locked') NOT NULL DEFAULT 'assigned',
  `reason` enum('mandatory_policy','client_requirement','compliance','upskilling') NOT NULL DEFAULT 'upskilling',
  `source` enum('admin','manager','pathway') NOT NULL DEFAULT 'admin',
  `pathway_id` char(36) DEFAULT NULL,
  `pathway_sequence` int(11) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `completed_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `assignments`
--

INSERT INTO `assignments` (`id`, `course_id`, `user_id`, `assigned_by`, `deadline`, `status`, `reason`, `source`, `pathway_id`, `pathway_sequence`, `notes`, `completed_at`, `created_at`, `updated_at`) VALUES
('38b5ddc7-ccb9-4479-b180-2d56d784d305', 'a3078704-23ae-4d48-ac34-cb43b9a9c5c2', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-12-25', 'assigned', 'client_requirement', 'admin', '13c0fd86-cb27-4a8c-af03-422dcc83cc01', 2, NULL, NULL, '2026-11-25 18:28:43', '2026-11-25 18:43:24'),
('3d7ed57b-3f85-4a8e-ab5d-cc8ec45d5e70', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', '9633ec5d-c723-4088-afb4-0c194c0adb67', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-12-25', 'approved', 'mandatory_policy', 'admin', '13c0fd86-cb27-4a8c-af03-422dcc83cc01', 1, NULL, '2026-11-25 11:27:31', '2026-11-25 16:48:07', '2026-11-25 17:36:01'),
('5ef72461-f801-4b8d-af6d-1c36b49b78ea', 'a3078704-23ae-4d48-ac34-cb43b9a9c5c2', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-12-25', 'approved', 'client_requirement', 'admin', '13c0fd86-cb27-4a8c-af03-422dcc83cc01', 2, NULL, '2026-11-25 13:06:04', '2026-11-25 18:28:43', '2026-11-25 18:43:24'),
('7a157bc5-90e5-4ceb-b07e-ce0b209b9ed9', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', 'd81cc7ad-8cd9-43ce-8760-667f19aea955', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-12-31', 'assigned', 'upskilling', 'pathway', '13c0fd86-cb27-4a8c-af03-422dcc83cc01', 1, NULL, NULL, '2026-11-25 17:32:34', '2026-11-25 17:32:34'),
('8c4392de-bcab-4fd8-87c2-5b74802eb90f', 'a3078704-23ae-4d48-ac34-cb43b9a9c5c2', '9633ec5d-c723-4088-afb4-0c194c0adb67', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-12-25', 'assigned', 'client_requirement', 'admin', '13c0fd86-cb27-4a8c-af03-422dcc83cc01', 2, NULL, NULL, '2026-11-25 18:28:43', '2026-11-25 18:43:24'),
('b6f2a0fc-cbfa-44ce-aef5-bd92d8032e66', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', 'cbdbd108-bdbf-4958-8062-841522cd5dd6', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-12-31', 'assigned', 'upskilling', 'pathway', '13c0fd86-cb27-4a8c-af03-422dcc83cc01', 1, NULL, NULL, '2026-11-25 17:32:22', '2026-11-25 17:32:22'),
('dbe6adff-ee4a-4c20-9248-4e9809906234', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-12-31', 'approved', 'upskilling', 'pathway', '13c0fd86-cb27-4a8c-af03-422dcc83cc01', 1, NULL, '2026-11-25 12:49:42', '2026-11-25 17:39:21', '2026-11-25 18:19:42'),
('e98ca9c1-ee50-4654-8bd1-40c188a35f1a', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-12-31', 'assigned', 'upskilling', 'pathway', '13c0fd86-cb27-4a8c-af03-422dcc83cc01', 1, NULL, NULL, '2026-11-25 17:39:21', '2026-11-25 17:39:21');

-- --------------------------------------------------------

--
-- Table structure for table `audit_log`
--

CREATE TABLE `audit_log` (
  `id` char(36) NOT NULL,
  `actor_id` char(36) DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `entity_type` varchar(100) NOT NULL,
  `entity_id` varchar(255) DEFAULT NULL,
  `before_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`before_data`)),
  `after_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`after_data`)),
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `ip_address` varchar(45) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `audit_log`
--

INSERT INTO `audit_log` (`id`, `actor_id`, `action`, `entity_type`, `entity_id`, `before_data`, `after_data`, `created_at`, `ip_address`) VALUES
('004565db-50cf-457b-9be2-fd253bb0afca', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-19 21:04:51', NULL),
('0061d6f2-7cc7-40d3-a17e-3eaa0cff3770', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'LOGIN_SUCCESS', 'auth', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'null', '{\"email\": \"franklin@kambaa.in\", \"roles\": [\"manager\"]}', '2026-11-25 17:11:51', NULL),
('00e4c143-f559-449d-9968-a9f199647451', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-18 17:17:58', NULL),
('021e415a-1736-453a-a273-427f3685550c', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 15:15:04', NULL),
('0242e4a5-5f36-4c87-b926-88e67790b00b', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', 'a30af4c1-7f80-4f01-9c5b-675e54216797', '{\"scope_type\": \"team\", \"scope_value\": \"DM\", \"year\": 2026}', 'null', '2026-11-25 13:13:34', NULL),
('02bfa826-ac07-4b20-af33-df02c8bdec2c', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 18:20:42', NULL),
('02e0da7c-a0e8-48f9-98a2-0d55f4c84b37', NULL, 'LOGIN_SUCCESS', 'auth', '94049710-a96b-425c-bec7-2f6e5cf5de92', 'null', '{\"email\": \"intern@demo-sgs.com\", \"roles\": [\"intern\"]}', '2026-11-19 18:30:24', NULL),
('0301173b-9f88-4528-95e0-480c0ec58ae6', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-21 17:46:10', NULL),
('061e6576-0654-4325-ab8b-7d07b585caf7', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-21 15:59:35', NULL),
('066edc1f-6c18-40f3-9f7a-40ad734a1177', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-19 18:10:14', NULL),
('07276e20-287e-4134-adb3-a201d6e0ba48', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-19 20:13:03', NULL),
('0802b9fa-7569-455d-8796-9f9d4f7311f4', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_DELETED', 'course', 'dfda03dc-9dce-4660-9599-40e83a3ad2ec', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-196DAF)\"}', 'null', '2026-11-25 12:29:59', NULL),
('08c14a9c-fc43-47cd-9a62-fea00c45615b', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_CREATED', 'course', 'a3078704-23ae-4d48-ac34-cb43b9a9c5c2', 'null', '{\"name\": \"Zoho creator\", \"fixed_credits\": 50, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-25 18:21:10', NULL),
('08d8308b-dc88-4df2-8248-d5f16ffb4c92', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-06-20 17:04:59', NULL),
('096cf960-618b-43c2-b18c-b221860925f9', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"sibi@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:40', NULL),
('0a38a713-a6eb-4a58-a609-5b2e17fc64b6', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-19 20:11:56', NULL),
('0a8c78b1-3ede-4117-969a-67a8e7ecd42a', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhinakaran@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:34', NULL),
('0aa89d72-54ba-443f-aba6-ff743a2e4560', '85870daa-273e-49bf-a92d-05dc484317d0', 'ASSIGNMENT_CREATED', 'assignment', 'ebb12538-365b-460e-b301-5939fd9a0ea8', 'null', '{\"course_id\": \"60f5b546-e1a6-4592-b1f6-d2c899813b2f\", \"user_id\": \"9633ec5d-c723-4088-afb4-0c194c0adb67\", \"deadline\": \"2026-12-31\", \"reason\": \"AssignmentReason.upskilling\"}', '2026-11-25 18:21:25', NULL),
('0ae40445-5c48-4119-8d5c-fef80839eb95', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 18:21:24', NULL),
('0b45200c-49eb-49fe-8671-333aa44d5b88', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-25 11:49:03', NULL),
('0bd1bc4d-8505-4247-91c9-965a54d8477b', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', 'e6df65fc-4723-4221-91f0-57fc0e27aace', '{\"scope_type\": \"team\", \"scope_value\": \"AI\", \"year\": 2026}', 'null', '2026-11-25 13:31:29', NULL),
('0c1eb7a6-eccb-4e93-a575-1d3ce5b2db0f', NULL, 'COURSE_CREATED', 'course', 'f1e18b28-a874-4304-98b0-ba436327cf28', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-BF3300)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-23 09:29:01', NULL),
('0c6699e1-0d36-45c5-ae10-941b7ba151ee', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-19 18:30:20', NULL),
('0d387f2e-668e-47ea-a7ee-6150de94e016', NULL, 'EVIDENCE_UPLOADED', 'evidence', '1e6268e4-dc2b-48eb-ae2b-4e45a41e7680', 'null', '{\"assignment_id\": \"8091f9dd-f647-4f4e-bd1f-b2298db8fcd6\", \"file_name\": \"certificate.pdf\", \"file_size\": 285}', '2026-11-23 09:29:01', NULL),
('0debc437-823d-4f45-8795-3937fe4d1e74', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 15:35:36', NULL),
('0e4daaa5-377d-4076-931d-7c3964211199', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-23 09:29:00', NULL),
('0e5fa12b-6567-45ea-9cda-0e42b8e8b406', '85870daa-273e-49bf-a92d-05dc484317d0', 'ASSIGNMENT_CREATED', 'assignment', 'b9efcdf1-089e-4d5a-899f-c90979671ebb', 'null', '{\"course_id\": \"41620a0e-2a1e-447b-a61c-0d6d55d25b38\", \"user_id\": \"69697c8f-91be-44b5-b13d-023038ca4b8c\", \"deadline\": \"2026-12-21\", \"reason\": \"AssignmentReason.upskilling\"}', '2026-11-21 17:12:09', NULL),
('0eae8635-b466-44fc-8f84-2125d71a2615', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"sibi@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:39', NULL),
('11493293-cacc-4a8a-8a87-bf01661f32af', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_DELETED', 'course', '5cf359e6-0bfa-42b5-8d97-1cf21380f2f5', '{\"name\": \"High Performance Microservices (SKILL-REDIS-196DAF)\"}', 'null', '2026-11-25 12:25:06', NULL),
('1156ac4a-72b7-42bd-86fa-e8384fc01fb1', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_DEACTIVATED', 'profile', 'b761dab5-2551-4550-8b96-bbb944b4200f', '{\"is_active\": true}', '{\"is_active\": false}', '2026-11-23 11:16:29', NULL),
('116842ed-9b72-4e78-8cee-6d39f3035544', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_CREATED', 'course', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', 'null', '{\"name\": \"Freshworks Developer\", \"fixed_credits\": 100, \"course_category\": \"CourseCategory.internal\"}', '2026-11-25 16:39:41', NULL),
('11f8ced3-64c5-4674-a666-f8f552fda4b1', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', '60a4d4b2-2edb-4b16-865b-699a3a80bd4e', 'null', '{\"email\": \"chart_test.mgr1@kambaa.in\", \"full_name\": \"Chart Manager Alpha\", \"role\": \"manager\", \"reporting_manager_id\": \"85870daa-273e-49bf-a92d-05dc484317d0\", \"collaborating_employee_id\": null}', '2026-11-23 12:47:04', NULL),
('125f768f-d4be-4555-b047-879317a29a35', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-23 17:50:57', NULL),
('135eebdf-e48e-4d0f-93f7-b46ced30ba43', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', 'a68757eb-11ce-4b65-a06d-883cd5613c7d', 'null', '{\"email\": \"test.admin@kambaa.in\", \"full_name\": \"Test Admin Valid\", \"role\": \"admin\", \"reporting_manager_id\": null, \"collaborating_employee_id\": null}', '2026-11-23 11:01:09', NULL),
('13b29862-97f2-4163-b16e-4bf0992146f2', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', '43c62ff5-7036-4694-8239-51b9e247c04b', '{\"scope_type\": \"team\", \"scope_value\": \"AI\", \"year\": 2026}', 'null', '2026-11-25 13:25:04', NULL),
('13ef7396-7dc3-470d-b32e-72518bec7857', '85870daa-273e-49bf-a92d-05dc484317d0', 'BADGES_AWARDED', 'user', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'null', '{\"badges\": [\"Cloud Pioneer\"]}', '2026-11-25 18:19:42', NULL),
('143672ba-8b05-48c7-8e6b-522dbc252877', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:25:56', NULL),
('1602fa9f-13f1-4bdf-bb6a-b8112d24604d', NULL, 'LOGIN_SUCCESS', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-21 16:01:47', NULL),
('1616a2d5-888c-494e-9482-bd66dcf870f5', '85870daa-273e-49bf-a92d-05dc484317d0', 'EVIDENCE_REJECTED', 'evidence', '54c35516-6204-4565-82ed-3fe1fa829027', '{\"status\": \"pending\"}', '{\"status\": \"rejected\", \"rejection_reason\": \"This is not valid certificate\"}', '2026-11-25 18:34:20', NULL),
('162bd426-87d0-4801-a570-a937e3ef7564', NULL, 'LOGIN_SUCCESS', 'auth', '94049710-a96b-425c-bec7-2f6e5cf5de92', 'null', '{\"email\": \"intern@demo-sgs.com\", \"roles\": [\"intern\"]}', '2026-11-21 15:38:56', NULL),
('16c48519-ab91-4669-889f-20801e279d67', NULL, 'COURSE_CREATED', 'course', 'c7745c07-3d5a-45f6-afba-a258c83830b6', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-BF3300)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-23 09:29:00', NULL),
('171b891f-9970-4965-ab8f-e30f47501200', '85870daa-273e-49bf-a92d-05dc484317d0', 'ASSIGNMENT_DELETED', 'assignment', '31124ee7-c497-4f07-b1f8-09c59b9da620', '{\"user_id\": \"0234c989-c3e5-4a04-93d9-2c6edeb5265b\", \"course_id\": \"e9fc2345-88fd-4170-b058-e7e80622a8bc\", \"status\": \"assigned\"}', 'null', '2026-11-25 17:39:07', NULL),
('173582d3-1300-46d4-9fff-6ca3477f70c8', NULL, 'LOGIN_SUCCESS', 'auth', '69697c8f-91be-44b5-b13d-023038ca4b8c', 'null', '{\"email\": \"manager2@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-21 16:01:50', NULL),
('178be7d0-e8c5-4266-a97a-619bf7ca0493', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-18 15:38:55', NULL),
('1874354a-bd0f-4eff-a9b6-ee4fb8ffa5d5', NULL, 'COURSE_CREATED', 'course', '707b9cf6-ac44-4620-b459-7a57b2b91f29', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-AE7CC5)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:27:08', NULL),
('19217e28-641a-498e-8330-f01a2087ae1e', NULL, 'EVIDENCE_APPROVED', 'evidence', '1e6268e4-dc2b-48eb-ae2b-4e45a41e7680', '{\"status\": \"pending\"}', '{\"status\": \"approved\", \"credits_awarded\": 15}', '2026-11-23 09:29:01', NULL),
('19f76041-d962-4044-b1fa-dbdcb52de40a', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-21 15:39:57', NULL),
('1b20ff06-3a00-452c-acf2-19bf29ea6d7b', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:28:14', NULL),
('1b5820a8-41d5-4839-aa8c-edd86ce4f1bb', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 15:42:42', NULL),
('1c30752d-e362-498d-96fb-a228c7c653d8', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', '101cbe4c-d8b8-491b-83e0-e645599e5e65', '{\"scope_type\": \"individual\", \"scope_value\": \"9633ec5d-c723-4088-afb4-0c194c0adb67\", \"year\": 2026}', 'null', '2026-11-25 13:28:18', NULL),
('1d7c129d-ca88-418f-9b00-6cebfc9b7d3a', '85870daa-273e-49bf-a92d-05dc484317d0', 'ORG_CHART_REASSIGN', 'profile', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', '{\"reporting_manager_id\": \"d81cc7ad-8cd9-43ce-8760-667f19aea955\", \"old_manager_name\": \"Dhinakaran\"}', '{\"reporting_manager_id\": \"cbdbd108-bdbf-4958-8062-841522cd5dd6\", \"new_manager_name\": \"Priyanka\"}', '2026-11-23 13:13:46', '127.0.0.1'),
('1d833998-b788-4330-bd60-324985afd460', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-19 18:30:17', NULL),
('1df48430-4dfa-4d03-a5c1-f0c6ac88fe35', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', '0e5b5e00-66d6-494f-a175-1d70ac3e177a', 'null', '{\"email\": \"test.employee@kambaa.in\", \"full_name\": \"Test Employee One\", \"role\": \"employee\", \"reporting_manager_id\": \"260488cd-3f87-4e99-8488-6c870e88e505\", \"collaborating_employee_id\": null}', '2026-11-23 11:01:10', NULL),
('1ec5dbc8-0cfc-4133-9c3d-7fefad104d91', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', 'e8ed6431-e731-4b19-91e4-b9a1c4e06689', 'null', '{\"email\": \"chart_test.mgr2@kambaa.in\", \"full_name\": \"Chart Manager Beta\", \"role\": \"manager\", \"reporting_manager_id\": \"85870daa-273e-49bf-a92d-05dc484317d0\", \"collaborating_employee_id\": null}', '2026-11-23 12:47:05', NULL),
('1ef592a5-5117-48e2-8890-9af379107166', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_ACTIVATED', 'profile', '1255c91d-f17f-446b-836d-bf26830b7588', '{\"is_active\": false}', '{\"is_active\": true}', '2026-11-20 18:55:55', NULL),
('1f461cee-7b83-4fa2-a97a-65f992f0e922', NULL, 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"Engineering\", \"target\": \"4e7c0c76-2b94-4cd4-9b57-b49b34b1b12c\", \"created\": 7, \"skipped\": 1, \"users\": 8}', '2026-11-21 17:46:46', NULL),
('1f71071b-9243-4196-a5a8-16bc5663d939', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-21 15:38:49', NULL),
('1fbb977e-a7bc-4de9-b3ff-89a5247d1133', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', 'fb1f184e-3ebf-44e7-9193-6fa036e0488e', '{\"scope_type\": \"team\", \"scope_value\": \"AI\", \"year\": 2026}', 'null', '2026-11-25 13:28:18', NULL),
('2104a8e6-195e-4726-93f6-b5c593b97557', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:26:20', NULL),
('2104ffbd-8761-47a0-a279-8939f6a8c621', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-19 21:02:03', NULL),
('2197bced-edb5-45ab-a13b-627541d36755', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-19 18:33:34', NULL),
('21e3bc40-367e-4ca0-aab0-7a4958c87e9b', NULL, 'COURSE_CREATED', 'course', '8c9d2bb1-770f-4bd9-a3a1-764b0001f610', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-2B23FC)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:28:40', NULL),
('2202a566-6c53-4535-8c6d-77af1db08cd9', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'LOGIN_SUCCESS', 'auth', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'null', '{\"email\": \"sobika@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-25 16:09:37', NULL),
('220f0ac8-d6b0-4280-be2b-c0fe7d2e0b0a', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-25 18:21:23', NULL),
('2364f0bb-5bed-4f38-a0a7-927d45e7776d', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_PUBLISHED', 'course', '5cf359e6-0bfa-42b5-8d97-1cf21380f2f5', '{\"is_published\": false}', '{\"is_published\": true, \"name\": \"High Performance Microservices (SKILL-REDIS-196DAF)\"}', '2026-11-23 18:46:59', NULL),
('2458e998-c5a0-4917-9d34-ff2a40675d35', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', '43fe9cc6-43fa-48e7-aad4-dccba27f046d', 'null', '{\"email\": \"chart_test.emp1@kambaa.in\", \"full_name\": \"Chart Dev Person\", \"role\": \"employee\", \"reporting_manager_id\": \"60a4d4b2-2edb-4b16-865b-699a3a80bd4e\", \"collaborating_employee_id\": null}', '2026-11-23 12:47:06', NULL),
('250fd93a-0e42-485e-a6ec-7b2f7988ccfc', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_PUBLISHED', 'course', 'dfda03dc-9dce-4660-9599-40e83a3ad2ec', '{\"is_published\": false}', '{\"is_published\": true, \"name\": \"Cloud Deployment Patterns (SKILL-REDIS-196DAF)\"}', '2026-11-23 18:47:01', NULL),
('25681199-4e23-43e4-9821-e3bd71bed463', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-25 15:43:44', NULL),
('25be8dc9-5c13-4103-825e-ade3ded5c8ca', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-23 17:50:53', NULL),
('25c0a783-f204-4eb4-a1e4-149a7e6ea84c', NULL, 'COURSE_CREATED', 'course', '5f796e2e-e8f9-4c2c-850c-48cb54c76c40', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-C14DB3)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:31:23', NULL),
('26eca087-0c57-43f4-8b02-325c7cc555bb', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-23 09:28:09', NULL),
('290abb1b-0f99-495c-8db3-ee0b621b81ed', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_DELETED', 'course', '60f5b546-e1a6-4592-b1f6-d2c899813b2f', '{\"name\": \"E2E Certified Course c2addc\"}', 'null', '2026-11-25 18:21:25', NULL),
('29a010db-e26b-44bb-912b-b0b64208d9d1', NULL, 'LOGIN_SUCCESS', 'auth', '69697c8f-91be-44b5-b13d-023038ca4b8c', 'null', '{\"email\": \"manager2@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-21 16:02:17', NULL),
('29a50b1d-7085-446e-950e-502c65d4bb95', NULL, 'LOGIN_SUCCESS', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 21:03:09', NULL),
('2a51404d-a369-40c2-a19d-6a5e810734dc', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"sobika@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:43', NULL),
('2a6919cd-3c7f-4f4d-a6aa-144d6a0193f2', '85870daa-273e-49bf-a92d-05dc484317d0', 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"Tech\", \"target\": \"a3078704-23ae-4d48-ac34-cb43b9a9c5c2\", \"created\": 3, \"skipped\": 0, \"users\": 3}', '2026-11-25 18:28:43', NULL),
('2aa4ebdf-1a78-4157-b7f2-f4307ad18903', NULL, 'COURSE_CREATED', 'course', 'bb129424-d6bf-4d52-93f6-81598d9955ae', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-6404B2)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:26:20', NULL),
('2ac7437b-03db-4295-881a-b0a9221c8598', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-23 09:40:08', NULL),
('2b1c2093-26ca-4dad-a8fa-52d07a6ad0e0', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:30', NULL),
('2cb54e04-6795-4bc2-8116-4bef2bcf3096', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-21 16:04:57', NULL),
('2cc16c6b-6c7c-43be-a190-9d7666eee9a0', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:31', NULL),
('2d7c9551-45d9-429a-ba69-e1d1ffc28583', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'EVIDENCE_UPLOADED', 'evidence', '54c35516-6204-4565-82ed-3fe1fa829027', 'null', '{\"assignment_id\": \"5ef72461-f801-4b8d-af6d-1c36b49b78ea\", \"file_name\": \"ok.pdf\", \"file_size\": 44}', '2026-11-25 18:33:25', NULL),
('2db82017-d611-47d0-862e-01c14c443f62', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"employee@demo-sgs.com\", \"reason\": \"invalid_credentials\"}', '2026-11-19 20:45:32', NULL),
('2e283bbf-4283-4639-bb0c-36c8f487cbbe', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:25:56', NULL),
('2e4096d8-52db-4107-ab7b-c4354f0aaaca', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'EVIDENCE_UPLOADED', 'evidence', '9d247951-b9f8-4fd4-a7c0-0c7edd749025', 'null', '{\"assignment_id\": \"5ef72461-f801-4b8d-af6d-1c36b49b78ea\", \"file_name\": \"cert.pdf\", \"file_size\": 44}', '2026-11-25 18:35:56', NULL),
('2e67ca5d-89dc-4c27-bfde-eae93610835c', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'EVIDENCE_UPLOADED', 'evidence', '432445fc-0b3b-48c8-b3bc-82dba4860046', 'null', '{\"assignment_id\": null, \"file_name\": \"cert.pdf\", \"file_size\": 44}', '2026-11-25 17:26:07', NULL),
('2ec1e5fd-1d14-49b7-89ad-16015d66baab', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-23 09:28:20', NULL),
('2f9684dd-b100-4cdc-99d4-4da334471337', NULL, 'COURSE_CREATED', 'course', '8059f363-c005-414a-8a53-ca43681af3d5', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-D15A13)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-23 09:28:20', NULL),
('2fcabeb5-dc3a-4ca1-9f45-ae9e2448e3c2', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-25 11:48:53', NULL),
('2ff6c929-c91c-4829-947c-26ab2fd80310', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 20:46:12', NULL),
('307a5f26-c1f2-4a39-8f54-b07d05c1c49f', NULL, 'PATHWAY_ASSIGNED', 'pathway', '5dd328c3-e3ab-477a-b361-1f8fc9275d65', 'null', '{\"user_id\": \"194a4eb1-5b88-4f60-aec4-cc792f7b7218\", \"created\": 2, \"skipped\": 0}', '2026-11-21 19:28:40', NULL),
('31054db8-db27-4c51-9237-fd6502b89308', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 21:01:13', NULL),
('31061ee6-7d35-4c26-869f-6e701ba52275', '85870daa-273e-49bf-a92d-05dc484317d0', 'EVIDENCE_APPROVED', 'evidence', '760ae98d-a8d7-43db-a44a-09a37e76f9a4', '{\"status\": \"pending\"}', '{\"status\": \"approved\", \"credits_awarded\": 5}', '2026-11-21 18:54:50', NULL),
('3112be9d-9ba2-4a91-98e1-718c0a5b241e', NULL, 'COURSE_CREATED', 'course', '7853dc9d-c0fd-478c-956c-e8d7a9f40588', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-2B23FC)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-21 19:28:40', NULL),
('31736a82-9fea-4547-a01f-93ab926e4f24', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:30', NULL),
('3179b4a7-cbc2-4694-b32b-34b6fe74d229', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'LOGIN_SUCCESS', 'auth', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'null', '{\"email\": \"sobika@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-25 16:10:27', NULL),
('31c17aa1-6f9d-47e5-8202-12de5384d1bc', NULL, 'LOGIN_FAILED', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"account_inactive\"}', '2026-11-18 17:19:20', NULL),
('33574b9f-d289-4f2b-84ba-e607f59ddd6c', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-25 13:28:39', NULL),
('34b76ef2-fe40-4379-8c04-8cb719ce38b0', NULL, 'COURSE_CREATED', 'course', '3cfa48b1-4de8-4e27-b5a0-b85c87a3cf77', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-449FD4)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:27:20', NULL),
('34f2320d-9887-4017-81ed-5533a4ede81c', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-21 15:38:54', NULL),
('34fb599b-06a8-4bca-841f-090407f8987e', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_PUBLISHED', 'course', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', '{\"is_published\": false}', '{\"is_published\": true, \"name\": \"Freshworks Partners Certified Solution Engineer\"}', '2026-11-25 16:48:11', NULL),
('35058839-5862-4356-b58a-1498841044f3', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 15:34:17', NULL),
('356bcf2a-7119-4756-9363-cd19edcb26ae', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 15:34:53', NULL),
('35ff0eaa-ef37-4471-b28b-038e4ffc6b1b', NULL, 'PATHWAY_ASSIGNED', 'pathway', 'cf3a25e5-cfa8-4f3a-8f04-d8b57d872563', 'null', '{\"user_id\": \"194a4eb1-5b88-4f60-aec4-cc792f7b7218\", \"created\": 2, \"skipped\": 0}', '2026-11-21 19:29:25', NULL),
('360ca44e-373f-49fd-9ed3-eed38b0b503d', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:27:33', NULL),
('36465c4f-ccf7-44ed-86ff-7e89a238086e', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 18:05:08', NULL),
('374cf3d9-2dca-4d72-87fc-916956a63cb8', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 18:02:10', NULL),
('3780491a-6b6b-414f-86ba-7abccf7fdac9', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'LOGIN_SUCCESS', 'auth', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'null', '{\"email\": \"franklin@kambaa.in\", \"roles\": [\"manager\"]}', '2026-11-25 11:50:54', NULL),
('3849a482-033e-4332-8d9d-419f1c5bfc57', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"employee@demo-sgs.com\", \"reason\": \"invalid_credentials\"}', '2026-11-19 20:45:30', NULL),
('38767b1e-6825-402d-878b-e5221469a9cd', NULL, 'PASSWORD_CHANGED', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\"}', '2026-11-19 19:05:44', NULL),
('38a3e63f-d5af-483f-9950-3e1840a5b6b3', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"franklin@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:33', NULL),
('39354569-a204-4a05-b932-44b56eb5eddc', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-21 16:00:25', NULL),
('39c96090-d9de-4f07-b4bf-cff7f16f24b3', NULL, 'COURSE_CREATED', 'course', '2bb10eb9-c9bd-48ae-b365-0fb65b9cd4ad', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-AE7CC5)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:27:08', NULL),
('3a11cbc1-edcb-4fc9-b920-b46681b83ba1', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-25 16:10:26', NULL),
('3a422cd7-d4d4-412b-bb18-fe62482bfcd5', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-18 16:10:27', NULL),
('3a7dd84b-1108-42a9-8a2e-ba47f7cd2b44', NULL, 'COURSE_CREATED', 'course', 'a7ef6a0c-8854-470b-bac3-0aebee8ae306', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-24702C)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:26:40', NULL),
('3b85e20f-e6e0-4b4d-a6f1-06567dff706c', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 18:30:22', NULL),
('3d342e88-4e52-40aa-949e-22078fbe0fec', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 15:33:30', NULL),
('3e252b34-3f08-4895-91cd-779683e87f43', '85870daa-273e-49bf-a92d-05dc484317d0', 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"DM\", \"target\": \"FreshworksCX pathways\", \"created\": 1, \"skipped\": 0, \"users\": 1}', '2026-11-25 17:32:34', NULL),
('3e85d6af-c587-44e9-86dc-ec6282c4aaa5', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-19 19:05:06', NULL),
('3e8f71bd-dafc-445a-9cff-e5677be871f4', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:37', NULL),
('3ed2998c-d353-46c1-ba00-8870696e9c6b', NULL, 'EVIDENCE_UPLOADED', 'evidence', 'd5af2403-57ad-4918-9127-9ee8f995382e', 'null', '{\"assignment_id\": \"5de878e9-1617-4c07-90fa-9e1d5cd3c5fc\", \"file_name\": \"ev.pdf\", \"file_size\": 44}', '2026-11-21 16:01:54', NULL),
('3f02fe8f-45d5-4904-8915-02a19d789384', NULL, 'EVIDENCE_APPROVED', 'evidence', '4d182366-e9f9-4511-9e8c-1c79be012c8c', '{\"status\": \"pending\"}', '{\"status\": \"approved\", \"credits_awarded\": 5}', '2026-11-21 16:10:29', NULL),
('411c08bb-4614-4f9a-bf49-8ca7a798d534', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-21 16:03:25', NULL),
('41f5a93e-f6ea-4e96-975e-f18bf144a0d3', '85870daa-273e-49bf-a92d-05dc484317d0', 'PATHWAY_ASSIGNED', 'pathway', '13c0fd86-cb27-4a8c-af03-422dcc83cc01', 'null', '{\"user_id\": \"b761dab5-2551-4550-8b96-bbb944b4200f\", \"created\": 0, \"skipped\": 1}', '2026-11-25 17:32:00', NULL),
('426762f8-0d6f-49f5-bbb9-5260771be002', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-23 18:01:39', NULL),
('429ff5fe-3b8d-4341-8710-d46ba9902fa5', '85870daa-273e-49bf-a92d-05dc484317d0', 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"DM\", \"target\": \"FreshworksCX pathways\", \"created\": 0, \"skipped\": 1, \"users\": 1}', '2026-11-25 17:36:18', NULL),
('4371e583-1f04-4a07-a5f3-a1e8e680d157', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:29', NULL),
('449db66f-da7d-4497-89e6-a3cbe26f260c', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 11:12:35', NULL),
('44ba9a93-c8ac-4617-8b89-01e03aa0e977', NULL, 'EVIDENCE_UPLOADED', 'evidence', '9addccbe-982d-4d93-b8d1-7cc44a1df570', 'null', '{\"assignment_id\": \"886e5bd8-6b26-4a42-9507-faf5356d5106\", \"file_name\": \"certificate.pdf\", \"file_size\": 285}', '2026-11-21 19:31:23', NULL),
('45198cfe-76df-46a8-b773-28612e4aaf84', NULL, 'LOGIN_SUCCESS', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 20:12:06', NULL),
('4594f9b5-8e3c-4208-a7a3-c252fc8cb30f', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:28:40', NULL),
('460c5cb4-b1f5-460f-83d9-0786a11a7d1f', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-25 18:21:24', NULL),
('460daea5-4b49-4be6-82d0-5cbd3cfa6848', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-19 18:33:32', NULL),
('466bb567-4723-409e-9180-f5f44db09f5a', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-19 20:19:08', NULL),
('466beb41-e0ae-4c57-9533-33f38da365c6', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', '580f83a9-6936-41b6-a82c-ff7a77c84b49', '{\"scope_type\": \"individual\", \"scope_value\": \"9633ec5d-c723-4088-afb4-0c194c0adb67\", \"year\": 2026}', 'null', '2026-11-25 13:50:43', NULL),
('46cfb5ba-cddb-4ed4-b128-7279b6f95ac0', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:25:11', NULL),
('472788e0-3f37-4df2-990f-6ed2df6d54d3', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:31:23', NULL),
('47905be6-c113-4cf6-859d-a16a3dcffad7', NULL, 'COURSE_CREATED', 'course', '27221e31-c76e-4963-bdaf-b64b226cd421', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-D5472F)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-21 19:25:56', NULL),
('47c8c312-45f8-404e-b545-57921c930989', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', '5ccd137d-c6b5-4138-bed2-fab2edbf2a91', 'null', '{\"email\": \"jagan@kambaa.in\", \"full_name\": \"jagan\", \"role\": \"admin\", \"reporting_manager_id\": null, \"collaborating_employee_id\": null}', '2026-11-23 11:00:18', NULL),
('480e4975-6eb2-437c-be1d-b72c64182990', NULL, 'LOGIN_SUCCESS', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-21 16:02:33', NULL),
('4881569e-bb90-461f-8265-5376f368d08b', NULL, 'BADGES_AWARDED', 'user', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"badges\": [\"Credit Earner\", \"First Steps\"]}', '2026-11-21 19:31:23', NULL),
('48cd8edb-1ba6-446f-a38d-675913600aa6', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:28:40', NULL),
('4a074939-fb61-494e-994c-6d4d4dd038a1', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-21 15:19:16', NULL),
('4a162a95-30e4-4152-a120-2ff337202b77', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 13:28:18', NULL),
('4aaa121c-ee2e-4514-b778-8a68b9ccbdea', NULL, 'COURSE_CREATED', 'course', '3f1ac3b3-36c6-4192-ae06-be28ee605514', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-CF514A)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:30:32', NULL),
('4b698b40-700b-44cb-b7b3-ee470473cce9', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 10:48:05', NULL),
('4c54ed0d-bf96-42df-ad14-be838bb79aa7', '85870daa-273e-49bf-a92d-05dc484317d0', 'ASSIGNMENT_DELETED', 'assignment', '2cd9c39e-4bc5-4e58-bd9f-2ecc9dbad34e', '{\"user_id\": \"7f15959e-cb66-4e75-9d47-9fab74b256fc\", \"course_id\": \"e9fc2345-88fd-4170-b058-e7e80622a8bc\", \"status\": \"assigned\"}', 'null', '2026-11-25 17:39:11', NULL),
('4c6011ca-0cb3-42bc-8a9e-1d8c82cf4343', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 17:36:01', NULL),
('4c65d380-7b71-43ed-be06-dfe26c704683', '85870daa-273e-49bf-a92d-05dc484317d0', 'EVIDENCE_APPROVED', 'evidence', '54cc9368-85fc-4256-8cc8-986b84933825', '{\"status\": \"pending\"}', '{\"status\": \"approved\", \"credits_awarded\": 15}', '2026-11-23 09:47:47', NULL),
('4c8cc25a-dc4f-4196-bcba-6fa2761ca00c', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 18:07:47', NULL),
('4cb7f760-5586-493a-b6cd-b83eb2a0ca44', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:26:40', NULL),
('4d353ab8-e585-4b46-9ad8-aa9e07b9ad79', NULL, 'COURSE_CREATED', 'course', '508d76cb-7b13-4bb3-b90d-c9a0f78edae7', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-196DAF)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:27:33', NULL),
('4dc84824-2fd0-4f01-ba66-7d2165c96260', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-25 16:09:36', NULL),
('4e78f544-db19-47f5-8256-62e10203e79b', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 21:00:56', NULL),
('4ed1b792-8fb2-4f3d-a6da-a6324504ec66', NULL, 'COURSE_CREATED', 'course', '954ce2f5-bbc5-4621-b047-6905bd019b7e', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-CF514A)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:30:32', NULL),
('4ed82154-286f-48e1-b40f-60f142cfd2ad', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"sobika@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:41', NULL),
('4eee15eb-d2c9-4dd4-9749-626be9422539', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:30:31', NULL),
('4efdf17d-f2aa-4856-bc73-e8f3e5359881', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', '57a38cb3-f9f0-4f5b-ad88-aa77c55a9d89', 'null', '{\"email\": \"test.intern@kambaa.in\", \"full_name\": \"Test Intern One\", \"role\": \"intern\", \"reporting_manager_id\": \"260488cd-3f87-4e99-8488-6c870e88e505\", \"collaborating_employee_id\": \"0e5b5e00-66d6-494f-a175-1d70ac3e177a\"}', '2026-11-23 11:01:10', NULL),
('4f16985e-8420-4d50-bb84-3ef80c493735', NULL, 'PATHWAY_ASSIGNED', 'pathway', 'a840af83-db92-44cf-9aab-a8932a2d6da5', 'null', '{\"user_id\": \"194a4eb1-5b88-4f60-aec4-cc792f7b7218\", \"created\": 2, \"skipped\": 0}', '2026-11-21 19:27:33', NULL),
('4f2d61cb-6afb-48dc-8d83-b19a533d6120', NULL, 'LOGIN_FAILED', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"account_inactive\"}', '2026-11-18 17:17:06', NULL),
('5050a642-0bda-453d-b90d-80e1fd759ded', NULL, 'LOGIN_SUCCESS', 'auth', '69697c8f-91be-44b5-b13d-023038ca4b8c', 'null', '{\"email\": \"manager2@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-21 16:02:35', NULL),
('51ce6d4e-7113-440a-9202-d3ed7eee4c0d', '85870daa-273e-49bf-a92d-05dc484317d0', 'ASSIGNMENT_CREATED', 'assignment', '38883a55-8ef0-4698-aa42-91d9b8c3d070', 'null', '{\"course_id\": \"41620a0e-2a1e-447b-a61c-0d6d55d25b38\", \"user_id\": \"5f809caf-edfe-4dd3-9770-9702c13ec9b8\", \"deadline\": \"2026-12-20\", \"reason\": \"AssignmentReason.upskilling\"}', '2026-11-20 19:25:22', NULL),
('51f3ea98-cafe-48f0-8d21-f435ce0a07ef', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-21 16:00:10', NULL),
('52108044-6bb5-4fab-a30b-855a625038ee', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-18 15:39:01', NULL),
('5293a508-e728-45c2-8473-f7050e2dc3be', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 13:12:47', NULL),
('529a51a5-20e2-4094-bda8-bd126a830a93', NULL, 'COURSE_CREATED', 'course', '70725380-6e86-4aac-a384-9ea6d554eaf0', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-449FD4)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-21 19:27:20', NULL),
('529dd05e-61b5-47b4-b449-98bf2655dccc', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhinakaran@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:35', NULL),
('53b43ca1-657c-4bce-91f7-941ddac9b565', '85870daa-273e-49bf-a92d-05dc484317d0', 'ASSIGNMENT_CREATED', 'assignment', '58f101c6-77e1-4b53-acbf-d5ea4a9538ad', 'null', '{\"course_id\": \"bbc6b867-cadb-4b68-a110-825bdd93d32d\", \"user_id\": \"d81cc7ad-8cd9-43ce-8760-667f19aea955\", \"deadline\": \"2026-12-10\", \"reason\": \"AssignmentReason.upskilling\"}', '2026-11-25 12:25:29', NULL),
('54269391-37cb-4cd5-a78c-33d0dad64454', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 17:36:18', NULL),
('54ef7750-35c4-4f4d-8283-570275318746', '85870daa-273e-49bf-a92d-05dc484317d0', 'PATHWAY_ASSIGNED', 'pathway', 'a840af83-db92-44cf-9aab-a8932a2d6da5', 'null', '{\"user_id\": \"d81cc7ad-8cd9-43ce-8760-667f19aea955\", \"created\": 2, \"skipped\": 0}', '2026-11-23 15:50:56', NULL),
('55721a26-6e4e-4d4e-a848-f5b7c03ca7d4', NULL, 'COURSE_CREATED', 'course', 'f48f15c2-f8e9-469b-8cee-c736b5373ee5', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-D15A13)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-23 09:28:20', NULL),
('55883d39-c8fb-4297-8034-d5fa63ff9bcb', '85870daa-273e-49bf-a92d-05dc484317d0', 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"Engineering\", \"target\": \"ebe762f6-1c74-4d2d-a798-65c286580127\", \"created\": 7, \"skipped\": 1, \"users\": 8}', '2026-11-21 17:48:51', NULL),
('56c58812-e098-4262-ac83-156e1950f3e0', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:25:11', NULL),
('56f706b7-3ab7-4704-8865-3b41bca0b170', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-23 09:51:46', NULL),
('5757961f-5873-4265-a580-c09b9d42c46e', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-25 13:52:06', NULL),
('57a2f387-0211-43f3-ac51-dc1faaf310cf', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:38', NULL),
('58616f39-6744-475e-b854-6e1d2e2d3747', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 18:02:57', NULL),
('587ac6d9-57d4-4312-afe2-5c9ff444f041', NULL, 'COURSE_CREATED', 'course', 'b6ddff04-97b5-4499-87de-28dd2032ac0d', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-6404B2)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-21 19:26:20', NULL),
('594de897-b3b9-4b69-b2d3-11a768fa99fd', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 18:33:37', NULL),
('5a9cd310-aa55-4310-a01e-ba81dcef46c0', NULL, 'LOGIN_SUCCESS', 'auth', '94049710-a96b-425c-bec7-2f6e5cf5de92', 'null', '{\"email\": \"intern@demo-sgs.com\", \"roles\": [\"intern\"]}', '2026-11-19 20:12:08', NULL),
('5af667e3-1f58-4cd2-80ba-67e459be0c29', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', '224f92b3-b2aa-4584-a546-519ba6d2cc3f', '{\"scope_type\": \"individual\", \"scope_value\": \"7f15959e-cb66-4e75-9d47-9fab74b256fc\", \"year\": 2026}', 'null', '2026-11-25 17:42:21', NULL),
('5b1fd203-ea19-41f7-9011-974fd952d62e', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-21 15:39:44', NULL),
('5b58a793-d756-4995-9cf3-34554d869247', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-18 17:21:45', NULL),
('5c4aff17-46eb-498a-aa32-fe2872797574', NULL, 'EVIDENCE_UPLOADED', 'evidence', 'a255a3cc-55c8-4c67-b192-21529b8bbe56', 'null', '{\"assignment_id\": \"e6557478-3c6a-43fb-a323-776025175876\", \"file_name\": \"certificate.pdf\", \"file_size\": 285}', '2026-11-21 19:29:26', NULL),
('5c836c09-5b7e-4aaa-921d-86019aab86dd', NULL, 'LOGIN_FAILED', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"account_inactive\"}', '2026-11-18 17:17:19', NULL),
('5cf05fce-f0a5-4086-b653-4be41839762f', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'LOGIN_SUCCESS', 'auth', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'null', '{\"email\": \"franklin@kambaa.in\", \"roles\": [\"manager\"]}', '2026-11-25 13:52:07', NULL),
('5db1d0d0-c4dd-44f4-8309-01a09d3af56d', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-19 21:02:20', NULL),
('5db3027f-bf15-43ad-b1d5-94f5749e6ede', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"franklin@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:31', NULL),
('5e4dbd31-e182-4db7-b530-e029239e14f7', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_DELETED', 'course', '69253ec6-4b51-4d03-9003-1e12f835b3c0', '{\"name\": \"E2E Direct Course b2e4e0\"}', 'null', '2026-11-25 18:21:25', NULL),
('5ee0c04a-7fae-4dbd-a436-42d34d84f3f9', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:23:56', NULL),
('615c4170-0634-4535-b623-fcf355e1bb8c', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"sobika@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:41', NULL),
('6233683a-4004-4b52-b6e3-1e26268b2be0', NULL, 'EVIDENCE_UPLOADED', 'evidence', '4d182366-e9f9-4511-9e8c-1c79be012c8c', 'null', '{\"assignment_id\": \"4dcce8ae-05ac-437a-9ec7-1a517f0eef67\", \"file_name\": \"ev5.pdf\", \"file_size\": 44}', '2026-11-21 16:10:27', NULL),
('63f26aff-488a-48af-ac1c-285d39c97c32', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 14:30:01', NULL),
('641b0b2d-a92e-4a90-8c2a-8e74d3bc77c2', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-27 09:45:24', NULL),
('64e0dcc8-2b9b-4833-8fff-dc2578029ae6', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-23 10:31:48', NULL),
('64ff15ac-e305-448b-8c97-258a3e66c2a2', NULL, 'EVIDENCE_UPLOADED', 'evidence', '0ad78aeb-7d18-486b-ba6e-09cfd831ca20', 'null', '{\"assignment_id\": \"95ba355f-9076-4b7d-8ac4-b14a33a23da9\", \"file_name\": \"certificate.pdf\", \"file_size\": 285}', '2026-11-21 19:30:32', NULL),
('65bcbae4-187e-4fe4-bba5-c211abb934e5', NULL, 'EVIDENCE_UPLOADED', 'evidence', '54cc9368-85fc-4256-8cc8-986b84933825', 'null', '{\"assignment_id\": \"da3b3201-c437-4e88-ae04-3eb34da23bdb\", \"file_name\": \"Screenshot 2026-06-13 221606.png\", \"file_size\": 7903}', '2026-11-23 09:46:58', NULL),
('65f4707f-c6f1-45af-9407-f95bd5766968', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 20:12:03', NULL),
('66a2d830-4769-4cb8-8bde-f17578e2d42e', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:27:33', NULL),
('66aee2da-9587-4583-b4e7-89620c6d4edf', NULL, 'COURSE_CREATED', 'course', 'c0bae520-03be-4c5d-bee3-d9c27139ae86', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-449FD4)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:27:20', NULL),
('67139657-c14a-47c9-85fd-ed7a440946e3', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'LOGIN_SUCCESS', 'auth', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'null', '{\"email\": \"franklin@kambaa.in\", \"roles\": [\"manager\"]}', '2026-11-25 15:43:43', NULL);
INSERT INTO `audit_log` (`id`, `actor_id`, `action`, `entity_type`, `entity_id`, `before_data`, `after_data`, `created_at`, `ip_address`) VALUES
('67cb7a68-7a20-461a-9c30-846268e4256a', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhinakaran@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:36', NULL),
('67dcac1d-8766-4098-b632-5fd999f533d8', NULL, 'LOGIN_SUCCESS', 'auth', '3ca6e64c-1521-4481-89c8-b1dce5199f64', 'null', '{\"email\": \"intern2@demo-sgs.com\", \"roles\": [\"intern\"]}', '2026-11-19 21:03:14', NULL),
('68087bf5-e728-45cc-985e-f899563b6c86', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-19 18:17:10', NULL),
('693f9a65-74a4-45e5-aa4f-a84515ae9fcc', NULL, 'COURSE_CREATED', 'course', '51937560-ef06-4c26-94ac-a476db3aafa0', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-CF514A)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-21 19:30:32', NULL),
('696d7eb1-07f8-417f-9cc9-b88a096acddb', NULL, 'EVIDENCE_UPLOADED', 'evidence', '89d58dbc-cd2d-46b2-b821-dd93e86320a5', 'null', '{\"assignment_id\": \"4dcce8ae-05ac-437a-9ec7-1a517f0eef67\", \"file_name\": \"ok.pdf\", \"file_size\": 44}', '2026-11-19 21:04:58', NULL),
('6a6ccb4a-a199-401f-829f-243a2d90fc71', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-19 21:04:10', NULL),
('6aade42c-33a4-4f6e-87da-7b7439d7e888', '85870daa-273e-49bf-a92d-05dc484317d0', 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"Sales\", \"target\": \"FreshworksCX pathways\", \"created\": 1, \"skipped\": 0, \"users\": 1}', '2026-11-25 17:32:22', NULL),
('6afeed60-a73c-4817-8c5d-186c7a50b5e3', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'BADGES_AWARDED', 'user', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"badges\": [\"Cloud Pioneer\"]}', '2026-11-25 16:57:31', NULL),
('6b143f8a-8d7f-4e79-9ca8-7ebf5f4be8ea', '85870daa-273e-49bf-a92d-05dc484317d0', 'EVIDENCE_APPROVED', 'evidence', 'd2a4f603-5ac5-4633-a9f6-9c4a3adae880', '{\"status\": \"pending\"}', '{\"status\": \"approved\", \"credits_awarded\": 30}', '2026-11-25 18:21:25', NULL),
('6bf87080-0597-4f34-995a-aede4527a04c', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-21 16:04:01', NULL),
('6bfba84e-e88e-47fa-9070-cad964885dd5', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', 'c34e14f3-ce2c-4c6b-874f-6b849cb4767e', '{\"scope_type\": \"individual\", \"scope_value\": \"9633ec5d-c723-4088-afb4-0c194c0adb67\", \"year\": 2026, \"period\": \"Q4\"}', 'null', '2026-11-25 15:35:36', NULL),
('6c20ec58-3dd7-4c30-8a24-5c445a88ac99', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-19 20:11:59', NULL),
('6d400f79-ceaf-44b4-8f0b-c5cb630d85f0', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-25 11:53:11', NULL),
('6de17b95-8248-448f-b605-aaa4ee603586', NULL, 'EVIDENCE_UPLOADED', 'evidence', '3e59d2d1-08bd-484c-9f1f-5cf5710d5d91', 'null', '{\"assignment_id\": null, \"file_name\": \"prior.pdf\", \"file_size\": 44}', '2026-11-19 21:05:17', NULL),
('70044431-075d-4a46-b6b7-23d4d1d8ca5e', NULL, 'EVIDENCE_UPLOADED', 'evidence', '5fc8e585-8dfc-44d5-9429-1778590ee62f', 'null', '{\"assignment_id\": \"bd3af50f-5465-420d-8c34-d8053cf8cf20\", \"file_name\": \"ev4.pdf\", \"file_size\": 44}', '2026-11-21 16:05:02', NULL),
('7038d21b-81a1-4a46-b302-bb75b916ed61', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-18 17:33:15', NULL),
('707d5454-569c-464e-80c6-f648b9f46645', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 17:07:01', NULL),
('71ff87fa-e755-4bd9-b8dc-39342bf1bc1b', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 15:35:11', NULL),
('72a1b8bb-dc33-4e7f-8df8-58bd7704e06c', '85870daa-273e-49bf-a92d-05dc484317d0', 'ASSIGNMENT_CREATED', 'assignment', '2b1fa378-4f79-4134-abe2-8d9e756ca27b', 'null', '{\"course_id\": \"bbc6b867-cadb-4b68-a110-825bdd93d32d\", \"user_id\": \"d81cc7ad-8cd9-43ce-8760-667f19aea955\", \"deadline\": \"2026-12-10\", \"reason\": \"AssignmentReason.upskilling\"}', '2026-11-25 12:25:29', NULL),
('72f622dd-76b1-4dd4-9549-96c9496361fc', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'EVIDENCE_UPLOADED', 'evidence', 'f9e7e3c7-cd78-477d-b080-729db83dbc4c', 'null', '{\"assignment_id\": \"3d7ed57b-3f85-4a8e-ab5d-cc8ec45d5e70\", \"file_name\": \"Certificate of Achievement _ Learning.pdf\", \"file_size\": 244283}', '2026-11-25 16:51:38', NULL),
('73de8152-31d4-4bc7-8287-f8111c44ab3b', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'null', '{\"email\": \"franklin@kambaa.in\", \"full_name\": \"Franklin\", \"role\": \"manager\", \"reporting_manager_id\": \"85870daa-273e-49bf-a92d-05dc484317d0\", \"collaborating_employee_id\": null}', '2026-11-23 11:02:01', NULL),
('75cbe027-0723-48c5-8156-3e39fc309feb', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-27 09:45:18', NULL),
('7659814c-62f2-466c-b134-4bd186f32a15', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-23 16:42:07', NULL),
('77a6b0f7-e89e-4230-b139-ae0aa85801e9', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 20:13:08', NULL),
('782af184-60be-4844-8b79-d92690a92bfb', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-19 20:19:10', NULL),
('785bd0f7-ee4d-4dc6-9fca-d74a18c8db61', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_CREATED', 'course', '60f5b546-e1a6-4592-b1f6-d2c899813b2f', 'null', '{\"name\": \"E2E Certified Course c2addc\", \"fixed_credits\": 30, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-25 18:21:24', NULL),
('78939414-5ef7-40f3-8dd6-50d5703b65ed', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 17:06:49', NULL),
('7898b07d-614f-4f1c-b782-0d81c82745f4', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-19 20:13:01', NULL),
('7a26374c-eb38-491c-b638-028872ad54b9', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-06-20 15:05:39', NULL),
('7b8ae49f-24a2-4efd-8b58-a0fd6259afdd', NULL, 'COURSE_CREATED', 'course', 'a42c9657-67ea-48ac-929e-47eed636e0a0', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-2A0FB7)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:25:11', NULL),
('7bdee316-b18f-47bf-9f50-e1bec077e0f9', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-23 09:32:24', NULL),
('7da1f745-73eb-45be-bd31-ed1ba61350aa', NULL, 'COURSE_CREATED', 'course', 'afff0c6d-df53-4188-9a2c-d2d9e833a6ff', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-D15A13)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-23 09:28:20', NULL),
('7dc66972-c5bb-4383-b6ae-3000900c5363', NULL, 'intern_convert', 'profile', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', '{\"role\": \"intern\"}', '{\"role\": \"employee\", \"credits_reset\": 1}', '2026-06-11 21:55:36', NULL),
('7e1fb2fd-c9fc-4e09-bab9-6b0ce220a5f8', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', 'a3374801-83f3-4821-9521-78490adb3231', '{\"scope_type\": \"individual\", \"scope_value\": \"0234c989-c3e5-4a04-93d9-2c6edeb5265b\", \"year\": 2026, \"period\": \"Q4\"}', 'null', '2026-11-25 15:35:36', NULL),
('7ebc7b6d-0c84-4b41-9268-a23bb2aa1a60', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 11:49:18', NULL),
('7ed7665e-0b65-485c-b9ff-8d6253f1f0dc', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', 'cbdbd108-bdbf-4958-8062-841522cd5dd6', 'null', '{\"email\": \"priyanka@kambaa.in\", \"full_name\": \"Priyanka\", \"role\": \"manager\", \"reporting_manager_id\": \"85870daa-273e-49bf-a92d-05dc484317d0\", \"collaborating_employee_id\": null}', '2026-11-23 11:10:13', NULL),
('7f197b3d-80f8-4f86-b78b-6d03fad39b12', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_DEACTIVATED', 'profile', '85870daa-273e-49bf-a92d-05dc484317d0', '{\"is_active\": true}', '{\"is_active\": false}', '2026-11-23 10:52:08', NULL),
('7fca67b4-bb2a-48ce-940c-1d30eb94056b', NULL, 'COURSE_CREATED', 'course', '3db36ffc-0e84-489b-b914-bee95c81524d', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-24702C)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:26:40', NULL),
('803c6af7-245a-4f2b-989a-8400fc823161', NULL, 'LOGIN_MFA_PENDING', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\"}', '2026-11-19 21:18:37', NULL),
('808cacd7-7970-44d3-a177-a6cada6dcf32', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 12:59:27', NULL),
('83e48dc5-7d72-41df-8bc7-097b7a63aa0d', NULL, 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"all\", \"target\": \"41620a0e-2a1e-447b-a61c-0d6d55d25b38\", \"created\": 2, \"skipped\": 3, \"users\": 5}', '2026-11-21 17:46:19', NULL),
('8410bbd2-e722-44f0-8dca-dda3e2d4c8bd', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 18:05:36', NULL),
('8445dc13-57eb-40d0-9d85-72206269c326', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:38', NULL),
('84b16051-2e63-454f-9c28-485ca16ee888', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 17:04:51', NULL),
('84e0d2b7-de50-4cee-8f84-90be336a0165', '85870daa-273e-49bf-a92d-05dc484317d0', 'ASSIGNMENT_DELETED', 'assignment', 'c384f998-75c0-40d2-ae4b-5a87d2958e27', '{\"user_id\": \"b761dab5-2551-4550-8b96-bbb944b4200f\", \"course_id\": \"e9fc2345-88fd-4170-b058-e7e80622a8bc\", \"status\": \"assigned\"}', 'null', '2026-11-25 17:39:05', NULL),
('85720737-b342-42d9-9ae1-d31eef398b24', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:29:25', NULL),
('85c936cb-142c-49ab-abc0-eaa91a2d11d1', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhinakaran@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:34', NULL),
('85ca521a-3c18-4a96-a005-6d6cb001d91d', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"sibi@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:40', NULL),
('8629cc4b-1d2b-40e0-8d7f-ad2ddf5bd83d', NULL, 'LOGIN_FAILED', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"account_inactive\"}', '2026-11-18 17:17:49', NULL),
('863d7288-1838-4961-ac4e-5982b162b961', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', '260488cd-3f87-4e99-8488-6c870e88e505', 'null', '{\"email\": \"test.manager@kambaa.in\", \"full_name\": \"Test Manager One\", \"role\": \"manager\", \"reporting_manager_id\": \"85870daa-273e-49bf-a92d-05dc484317d0\", \"collaborating_employee_id\": null}', '2026-11-23 11:01:09', NULL),
('86dba3ce-cb81-4622-94a9-f64431c236b1', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhinakaran@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:35', NULL),
('87542892-dc0d-4f87-a075-273bcf3bce7d', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', '6a405d66-74d9-422c-8e40-21f0a7f81f44', '{\"scope_type\": \"team\", \"scope_value\": \"Tech\", \"year\": 2026, \"period\": \"Q4\"}', 'null', '2026-11-25 15:35:36', NULL),
('877a617a-5524-4555-a944-efe1f86ac62d', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_PUBLISHED', 'course', '69253ec6-4b51-4d03-9003-1e12f835b3c0', '{\"is_published\": false}', '{\"is_published\": true, \"name\": \"E2E Direct Course b2e4e0\"}', '2026-11-25 18:21:24', NULL),
('883674bd-7f9f-416d-aff4-e299dfaea284', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-26 10:06:03', NULL),
('88f4a8dc-0a30-4061-900c-7c195193d6ba', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_DELETED', 'course', 'bbc6b867-cadb-4b68-a110-825bdd93d32d', '{\"name\": \"Temporary Test Course for Deletion\"}', 'null', '2026-11-25 12:25:29', NULL),
('899370f7-2fc4-455f-9c4f-17abae94ccfd', NULL, 'EVIDENCE_UPLOADED', 'evidence', '4a5018fd-6051-4282-bed6-3ffc7f02fcf0', 'null', '{\"assignment_id\": null, \"file_name\": \"prior.pdf\", \"file_size\": 44}', '2026-11-19 20:19:30', NULL),
('89be4645-6858-4816-9c3c-9e58b7a3981a', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"sobika@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:42', NULL),
('8abe581b-c64d-4486-b194-ca0f50e75db3', NULL, 'LOGIN_SUCCESS', 'auth', '3ca6e64c-1521-4481-89c8-b1dce5199f64', 'null', '{\"email\": \"intern2@demo-sgs.com\", \"roles\": [\"intern\"]}', '2026-11-19 21:01:06', NULL),
('8ae504be-bff7-4669-80e2-23e16af2d51b', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-18 17:17:10', NULL),
('8af3cb82-c2af-41b2-9fa8-2de3d7200664', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:27:19', NULL),
('8b4a679b-29c0-4099-a55e-ca8542f77035', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'EVIDENCE_UPLOADED', 'evidence', 'd2a4f603-5ac5-4633-a9f6-9c4a3adae880', 'null', '{\"assignment_id\": \"ebb12538-365b-460e-b301-5939fd9a0ea8\", \"file_name\": \"cert.pdf\", \"file_size\": 44}', '2026-11-25 18:21:25', NULL),
('8bce3a07-c6cb-4192-a5a0-9308b104bc62', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 13:51:55', NULL),
('8bf9222d-6c1a-4918-91d7-d646d17cdb25', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-20 18:10:38', NULL),
('8c057e6e-f014-408f-b7bb-abe4db8208e3', '85870daa-273e-49bf-a92d-05dc484317d0', 'ORG_CHART_REASSIGN', 'profile', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', '{\"reporting_manager_id\": \"cbdbd108-bdbf-4958-8062-841522cd5dd6\", \"old_manager_name\": \"Priyanka\"}', '{\"reporting_manager_id\": \"d81cc7ad-8cd9-43ce-8760-667f19aea955\", \"new_manager_name\": \"Dhinakaran\"}', '2026-11-23 13:13:20', '127.0.0.1'),
('8c141e40-8207-43d2-9ade-51b9608c649c', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-24 18:45:43', NULL),
('8c44b152-9f48-4cc2-8078-728dc06595f1', '85870daa-273e-49bf-a92d-05dc484317d0', 'PATHWAY_ASSIGNED', 'pathway', 'a840af83-db92-44cf-9aab-a8932a2d6da5', 'null', '{\"user_id\": \"633d704b-ebb5-4521-b2e7-2ce530308ed7\", \"created\": 2, \"skipped\": 0}', '2026-11-23 09:44:16', NULL),
('8c63790c-8439-47e4-89bf-7341ec52d300', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"admin@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-26 10:49:47', NULL),
('8dc085ab-d6fd-473a-b393-c95d8196e53d', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', '3c1ccc07-dfd6-4189-acc7-a5301d48ccd1', '{\"scope_type\": \"individual\", \"scope_value\": \"9633ec5d-c723-4088-afb4-0c194c0adb67\", \"year\": 2026, \"period\": \"Q4\"}', 'null', '2026-11-25 15:43:42', NULL),
('8df0347c-d439-411d-babd-5589f77b1a32', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-23 18:01:38', NULL),
('8ed05e7b-4fd3-4d92-9a3f-d4c601f820bd', NULL, 'USER_DEACTIVATED', 'profile', '1255c91d-f17f-446b-836d-bf26830b7588', '{\"is_active\": true}', '{\"is_active\": false}', '2026-11-18 17:15:58', NULL),
('8f2b0d57-da43-41b2-95da-01dea969f80a', NULL, 'LOGIN_SUCCESS', 'auth', '69697c8f-91be-44b5-b13d-023038ca4b8c', 'null', '{\"email\": \"manager2@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-19 20:12:01', NULL),
('8f8e8c49-389b-4946-92d1-bc9790355f9c', NULL, 'COURSE_CREATED', 'course', '9d4008c7-274b-4e25-9150-1fe009e5187a', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-6404B2)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:26:20', NULL),
('903278d2-2baa-41b9-a05b-bf1b8fdb079b', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:27:20', NULL),
('90e5dc45-e223-43c5-bae2-077d1129a711', NULL, 'LOGIN_SUCCESS', 'auth', '94049710-a96b-425c-bec7-2f6e5cf5de92', 'null', '{\"email\": \"intern@demo-sgs.com\", \"roles\": [\"intern\"]}', '2026-11-19 18:33:39', NULL),
('912bdbfb-b709-4eb3-9901-46478d077f8b', NULL, 'LOGIN_MFA_FAILED', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', 'null', '2026-11-19 21:18:39', NULL),
('9261745d-a4ef-4f25-a42d-4a5ec88596ca', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', 'd94e67ea-056d-4203-90db-244e4b313d09', 'null', '{\"email\": \"test.employee@kambaa.in\", \"full_name\": \"Test Employee One\", \"role\": \"employee\", \"reporting_manager_id\": \"581fca83-2e37-449d-a5f8-5aee5366cbe5\", \"collaborating_employee_id\": null}', '2026-11-23 10:48:06', NULL),
('92e207dc-d174-4dbd-8522-5428a429983b', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 15:28:36', NULL),
('92ecf88d-bebe-4bf6-9ae0-d2eaddb142ee', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"employee@demo-sgs.com\", \"reason\": \"invalid_credentials\"}', '2026-11-19 21:03:07', NULL),
('944c0481-b035-4348-8aca-de106bd367fa', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-23 09:40:01', NULL),
('95ac7c68-c688-43be-a34a-a19fb1b2547a', NULL, 'EVIDENCE_UPLOADED', 'evidence', '573eeebc-0404-42fd-bebd-3e6a42fd1109', 'null', '{\"assignment_id\": \"4dcce8ae-05ac-437a-9ec7-1a517f0eef67\", \"file_name\": \"ok.pdf\", \"file_size\": 44}', '2026-11-19 20:46:16', NULL),
('95c9fe2e-ce8c-4f80-9bd3-1498210006ca', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 17:11:50', NULL),
('9636f2fd-3269-42b9-9aac-5ba04141795a', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-25 18:21:24', NULL),
('9662af19-5eda-45ca-adad-b4e4637afe8a', NULL, 'LOGIN_SUCCESS', 'auth', '94049710-a96b-425c-bec7-2f6e5cf5de92', 'null', '{\"email\": \"intern@demo-sgs.com\", \"roles\": [\"intern\"]}', '2026-11-19 20:19:19', NULL),
('9701d7e7-a19b-4e72-af6f-7d8bdb3d4524', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', 'fa3d4308-cf00-43e2-bc20-4750760d432c', '{\"scope_type\": \"team\", \"scope_value\": \"AI\", \"year\": 2026}', 'null', '2026-11-25 13:13:40', NULL),
('9776f3a0-2f12-47d2-b217-694e1171ec76', NULL, 'COURSE_CREATED', 'course', 'e7bf6c51-cfc1-434c-9421-063134995bc2', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-F4E28B)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:29:25', NULL),
('986e7873-36ba-45ed-9c28-b4b88b31a224', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 20:19:15', NULL),
('99b9139a-217a-4989-8a33-a3d24b5713cd', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"franklin@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:32', NULL),
('9a754679-8f93-4f58-aa17-fe6082d9baa0', NULL, 'PATHWAY_ASSIGNED', 'pathway', '37fa253d-56a4-4e05-bbdc-c54cb0b2549c', 'null', '{\"user_id\": \"194a4eb1-5b88-4f60-aec4-cc792f7b7218\", \"created\": 2, \"skipped\": 0}', '2026-11-21 19:30:32', NULL),
('9ad82a7b-0946-4910-a3dd-3c31355577a5', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_PUBLISHED', 'course', '2579cba0-cc90-40a0-ad00-1d41f267d26f', '{\"is_published\": false}', '{\"is_published\": true, \"name\": \"Cloud Deployment Patterns (SKILL-REDIS-C14DB3)\"}', '2026-11-23 09:38:47', NULL),
('9b0491a3-93aa-49a2-98f8-b8e2d2311a56', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-25 15:35:37', NULL),
('9b200adb-6ffe-418d-9428-0ac56419d827', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"sobika@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:42', NULL),
('9b3586ea-b8a9-4b56-81b0-c1718be8b693', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 20:45:19', NULL),
('9b87d616-a0cc-4853-836c-58691b0b47f3', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', 'dfb6a080-70d5-4927-b497-a91cca29f862', '{\"scope_type\": \"individual\", \"scope_value\": \"9633ec5d-c723-4088-afb4-0c194c0adb67\", \"year\": 2026}', 'null', '2026-11-25 13:29:44', NULL),
('9bf722cc-0996-4fb6-ab18-3fbdf93a3317', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:29', NULL),
('9c200f4b-1a78-46fa-94e3-249cb361a56c', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', '581fca83-2e37-449d-a5f8-5aee5366cbe5', 'null', '{\"email\": \"test.manager@kambaa.in\", \"full_name\": \"Test Manager One\", \"role\": \"manager\", \"reporting_manager_id\": \"85870daa-273e-49bf-a92d-05dc484317d0\", \"collaborating_employee_id\": null}', '2026-11-23 10:48:06', NULL),
('9c864e77-491a-4cb8-b327-0672262cddab', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-21 15:59:37', NULL),
('9cc39369-d9c9-4e37-8a30-73bb443af113', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-24 18:44:31', NULL),
('9d013592-a1d2-40da-b8d1-37f9dfd4c13a', NULL, 'COURSE_CREATED', 'course', 'dfda03dc-9dce-4660-9599-40e83a3ad2ec', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-196DAF)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-21 19:27:33', NULL),
('9d4809ea-7867-4e4c-a799-7aae72f3e46a', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 12:25:06', NULL),
('9d528441-df7a-4733-b002-329386e56ec0', NULL, 'PATHWAY_ASSIGNED', 'pathway', '4bb35400-5f0a-47a6-a6b8-42b0953ba715', 'null', '{\"user_id\": \"194a4eb1-5b88-4f60-aec4-cc792f7b7218\", \"created\": 2, \"skipped\": 0}', '2026-11-23 09:29:01', NULL),
('9df1dafd-076e-44b1-a668-2283e7b3a0f4', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-18 17:19:52', NULL),
('9e20578c-860a-4503-b815-285b7dfbf360', '85870daa-273e-49bf-a92d-05dc484317d0', 'EVIDENCE_APPROVED', 'evidence', 'ceca4c51-3cb3-4977-b5e8-f869134ef2bc', '{\"status\": \"pending\"}', '{\"status\": \"approved\", \"credits_awarded\": 100}', '2026-11-25 18:19:42', NULL),
('9e6945fa-572f-4c83-a495-46c6ffca423e', NULL, 'EVIDENCE_UPLOADED', 'evidence', '760ae98d-a8d7-43db-a44a-09a37e76f9a4', 'null', '{\"assignment_id\": \"4dcce8ae-05ac-437a-9ec7-1a517f0eef67\", \"file_name\": \"cert.pdf\", \"file_size\": 44}', '2026-11-19 20:19:24', NULL),
('9ec4e40d-4421-4655-8c9b-85aa7d064cd5', NULL, 'EVIDENCE_UPLOADED', 'evidence', '90b48b60-28ee-4dca-a409-08a6d71d2a03', 'null', '{\"assignment_id\": \"7f018c3e-3706-4da1-b9d4-f298385f205e\", \"file_name\": \"ev3.pdf\", \"file_size\": 44}', '2026-11-21 16:03:32', NULL),
('9f381cde-6e7a-4dba-881a-9ddc7b5b0955', NULL, 'LOGIN_SUCCESS', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 20:19:17', NULL),
('9f4be6e7-3249-4d2f-acb8-ec3c900fa8ca', NULL, 'COURSE_CREATED', 'course', 'fc67f4a9-9964-4575-920c-c08854ab2210', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-F4E28B)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:29:25', NULL),
('9f7c876c-3ec4-4674-9718-4fc0d5f7a1ec', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-21 16:10:23', NULL),
('a0813a30-8919-40ff-9ef3-da881d8d5431', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'EVIDENCE_APPROVED', 'evidence', 'f9e7e3c7-cd78-477d-b080-729db83dbc4c', '{\"status\": \"pending\"}', '{\"status\": \"approved\", \"credits_awarded\": 100}', '2026-11-25 16:57:31', NULL),
('a1573bd4-00a6-4085-9f96-49e5a4ab916d', '85870daa-273e-49bf-a92d-05dc484317d0', 'EVIDENCE_APPROVED', 'evidence', '9d247951-b9f8-4fd4-a7c0-0c7edd749025', '{\"status\": \"pending\"}', '{\"status\": \"approved\", \"credits_awarded\": 50}', '2026-11-25 18:36:04', NULL),
('a1671a81-14cf-43ad-948c-f0e071fb635e', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-21 16:04:55', NULL),
('a1c5d25e-475b-40d5-b9b7-9a8802adb235', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 15:28:19', NULL),
('a35978da-9a7c-4b2f-a625-38439f5afbfc', '85870daa-273e-49bf-a92d-05dc484317d0', 'EVIDENCE_APPROVED', 'evidence', '432445fc-0b3b-48c8-b3bc-82dba4860046', '{\"status\": \"pending\"}', '{\"status\": \"approved\", \"credits_awarded\": 0}', '2026-11-25 17:26:29', NULL),
('a4342473-6e8a-46b2-839a-14d644ffe487', NULL, 'COURSE_CREATED', 'course', '559860fc-3233-4902-bd67-d8a6d0d772ec', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-24702C)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-21 19:26:40', NULL),
('a4b1d1b4-c3ab-4c9c-9c0a-21d8e6c6f997', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-21 17:46:08', NULL),
('a580337e-1168-4abe-8ce6-200176b0a426', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 15:43:42', NULL),
('a6a9b223-20ea-4e5e-a469-e1f123a5710c', NULL, 'EVIDENCE_APPROVED', 'evidence', '3e59d2d1-08bd-484c-9f1f-5cf5710d5d91', '{\"status\": \"pending\"}', '{\"status\": \"approved\", \"credits_awarded\": 0}', '2026-11-19 21:05:19', NULL),
('a6bc3a91-d1ae-45da-9f16-a4deb8b2834c', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 21:03:04', NULL),
('a6c7af1c-5c15-4e01-b012-f870a218d201', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:23:57', NULL),
('a6f48789-9956-433e-bbfe-00d108c6bbff', NULL, 'LOGIN_MFA_PENDING', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\"}', '2026-11-19 21:18:32', NULL),
('a71da667-68b1-46bb-9ffa-4c2d502df3ab', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:37', NULL),
('a8bc5003-2645-4311-a658-70e03b9b6b0b', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"sibi@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:40', NULL),
('a8da28ac-6669-498a-bdec-3ecf7073cd51', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'LOGIN_SUCCESS', 'auth', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'null', '{\"email\": \"sobika@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-24 18:45:44', NULL),
('a8f0dc46-09e6-4f6a-b149-5574f1458465', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:30:31', NULL),
('a9643c95-2b2a-47d2-8d00-9170853cb440', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', 'ab4abb66-2cf3-4824-9ef5-6658b3058e5e', '{\"scope_type\": \"team\", \"scope_value\": \"Tech\", \"year\": 2026, \"period\": \"Q4\"}', 'null', '2026-11-25 15:43:42', NULL),
('a9ce75b8-fc50-4ca8-bb1b-87bbbae17da6', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', 'f5c6b179-6502-4cc3-be8b-b5db35261c8d', '{\"scope_type\": \"individual\", \"scope_value\": \"0234c989-c3e5-4a04-93d9-2c6edeb5265b\", \"year\": 2026, \"period\": \"Q4\"}', 'null', '2026-11-25 15:43:42', NULL),
('aa8e940a-54bf-42de-b8c5-6f0dd4a3f1a4', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-26 10:05:57', NULL),
('aa8eee8e-1b8e-415c-b2ff-23412f3b5d8b', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:27:08', NULL),
('ab46ee93-9636-4a59-8410-9f1e585f8341', '85870daa-273e-49bf-a92d-05dc484317d0', 'ASSIGNMENT_CREATED', 'assignment', '0e324059-260a-4fde-9be4-3552b7b0a9e2', 'null', '{\"course_id\": \"69253ec6-4b51-4d03-9003-1e12f835b3c0\", \"user_id\": \"9633ec5d-c723-4088-afb4-0c194c0adb67\", \"deadline\": \"2026-12-31\", \"reason\": \"AssignmentReason.upskilling\"}', '2026-11-25 18:21:25', NULL),
('ab7ff305-555b-491b-8e6d-6e621c774c6c', '85870daa-273e-49bf-a92d-05dc484317d0', 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"Tech\", \"target\": \"e9fc2345-88fd-4170-b058-e7e80622a8bc\", \"created\": 2, \"skipped\": 1, \"users\": 3}', '2026-11-25 17:29:06', NULL),
('abb1528d-ef40-4f2a-b905-41da0794b853', '85870daa-273e-49bf-a92d-05dc484317d0', 'ORG_CHART_REASSIGN', 'profile', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', '{\"reporting_manager_id\": \"cbdbd108-bdbf-4958-8062-841522cd5dd6\", \"old_manager_name\": \"Priyanka\"}', '{\"reporting_manager_id\": \"d81cc7ad-8cd9-43ce-8760-667f19aea955\", \"new_manager_name\": \"Dhinakaran\"}', '2026-11-23 13:12:56', '127.0.0.1'),
('abc15197-06b6-4a8d-90fa-c903248aeeb7', NULL, 'BADGES_AWARDED', 'user', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"badges\": [\"First Steps\"]}', '2026-11-21 16:01:56', NULL),
('ac59b5e7-7b55-42e5-b0a0-b39d3883db18', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-19 19:05:31', NULL),
('aca25cc1-7252-4503-8002-f257d7e8c9bd', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"franklin@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:33', NULL),
('acb2c1f6-5ea6-4d94-973e-9f33c8522b24', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:26:20', NULL),
('ad2abaa4-ab63-49fa-9306-e19e37adca32', NULL, 'COURSE_CREATED', 'course', 'cbd71e92-a1f5-439b-ae6c-8c1815911c5e', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-2A0FB7)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-21 19:25:11', NULL),
('aec36926-eaf9-4e24-ae12-b85d1992a215', NULL, 'BADGES_AWARDED', 'user', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"badges\": [\"Credit Earner\", \"First Steps\"]}', '2026-11-21 15:59:41', NULL),
('af9beb79-e813-42d9-864b-ad6998d56686', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"employee@demo-sgs.com\", \"reason\": \"invalid_credentials\"}', '2026-11-19 20:45:28', NULL),
('b0270ab0-e76a-4c29-a117-0c8fbe917a4c', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-24 18:44:43', NULL),
('b156cb16-a020-4e56-a587-7e27a32ffe82', NULL, 'COURSE_CREATED', 'course', '99106b74-f9bf-4665-b9f0-95743920956c', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-2B23FC)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:28:40', NULL),
('b19a9437-5c32-4a1a-935d-87ba29a95ee9', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 10:58:10', NULL),
('b2054888-0dfe-4c70-9996-0bb7217a2972', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 18:32:59', NULL),
('b23d1d0d-4eed-48ec-bfe5-520585f2127d', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 15:29:55', NULL),
('b307af0f-22ef-4a28-9b66-f0e04a075f71', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:28:22', NULL),
('b3be9e5c-c531-41e6-afe2-67af19224678', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'LOGIN_SUCCESS', 'auth', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'null', '{\"email\": \"franklin@kambaa.in\", \"roles\": [\"manager\"]}', '2026-11-24 18:45:43', NULL),
('b4dec1c3-efd6-49ba-a63e-a438beb33eac', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 15:19:40', NULL),
('b5df7ac5-eb25-4752-a7a1-dce37bb8274b', '85870daa-273e-49bf-a92d-05dc484317d0', 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"AI\", \"target\": \"FreshworksCX pathways\", \"created\": 0, \"skipped\": 2, \"users\": 2}', '2026-11-25 17:36:18', NULL),
('b61bf9c9-e7eb-4e97-8091-3705e524c61b', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"employee@demo-sgs.com\", \"reason\": \"invalid_credentials\"}', '2026-11-19 20:45:35', NULL),
('b69f5002-3186-4147-a901-7adf6a6f3b15', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 09:27:58', NULL),
('b6ffeda1-6455-4786-8db3-9f80f62d1154', '85870daa-273e-49bf-a92d-05dc484317d0', 'ASSIGNMENT_DELETED', 'assignment', '58f101c6-77e1-4b53-acbf-d5ea4a9538ad', '{\"user_id\": \"d81cc7ad-8cd9-43ce-8760-667f19aea955\", \"course_id\": \"bbc6b867-cadb-4b68-a110-825bdd93d32d\", \"status\": \"assigned\"}', 'null', '2026-11-25 12:25:29', NULL),
('b7fbfa75-5686-4835-92eb-f01ebf0a91dc', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-19 18:16:53', NULL),
('b90f5bda-4d27-4854-b745-5d36b2023581', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 21:03:21', NULL),
('b914db04-d93b-4561-9fc5-212605a5ff19', NULL, 'COURSE_CREATED', 'course', '5cf359e6-0bfa-42b5-8d97-1cf21380f2f5', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-196DAF)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:27:33', NULL),
('ba4b25c1-9df0-495b-ae64-00c2cf88bc28', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-18 17:21:38', NULL),
('bafe965e-33bb-475a-9b56-720d5cff99b3', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_CREATED', 'course', 'bbc6b867-cadb-4b68-a110-825bdd93d32d', 'null', '{\"name\": \"Temporary Test Course for Deletion\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.internal\"}', '2026-11-25 12:25:28', NULL),
('bb681329-a1a8-46d6-ae74-fb9fd127cdb4', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-25 18:21:22', NULL),
('bba138ee-7642-45fa-b441-a986f3c336f3', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-21 15:38:51', NULL),
('bbb6ba27-7fcd-4a43-b05d-d1f099958cbe', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-23 16:42:11', NULL),
('bd6a66a4-c7c8-4f96-8753-43161f0a31ee', NULL, 'ASSIGNMENT_CREATED', 'assignment', '5de878e9-1617-4c07-90fa-9e1d5cd3c5fc', 'null', '{\"course_id\": \"41620a0e-2a1e-447b-a61c-0d6d55d25b38\", \"user_id\": \"7660201a-cc2d-4bd9-8bf5-28d6f0684202\", \"deadline\": \"2030-01-01\", \"reason\": \"AssignmentReason.upskilling\"}', '2026-11-19 20:13:37', NULL),
('be28e3f5-12b8-4a9b-a61d-4afbeff53564', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-19 18:38:54', NULL),
('bf0eb1b2-e69f-4413-a6e8-de0c7f937967', NULL, 'LOGIN_SUCCESS', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 21:05:12', NULL),
('c0433199-4ffa-4a28-9bcf-390508856c02', NULL, 'LOGIN_SUCCESS', 'auth', 'b08c0d75-2126-4ff1-85a8-64152e4307fe', 'null', '{\"email\": \"employee@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-21 16:10:21', NULL),
('c0990743-fc48-41b0-b329-24c922371d07', NULL, 'MFA_ENABLED', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', 'null', '2026-11-19 21:18:30', NULL),
('c10f8b21-7d20-4113-8c7e-7d98036456d5', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:31:22', NULL),
('c1ca76b6-f05c-4ef5-af0f-f58ae475761c', NULL, 'EVIDENCE_APPROVED', 'evidence', '4a5018fd-6051-4282-bed6-3ffc7f02fcf0', '{\"status\": \"pending\"}', '{\"status\": \"approved\", \"credits_awarded\": 0}', '2026-11-19 20:19:36', NULL),
('c2ea8463-e716-4bae-8217-9058baa66195', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-21 18:06:17', NULL),
('c3dee8d8-374d-40c0-b5f8-60df31cd9321', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"employee@demo-sgs.com\", \"reason\": \"invalid_credentials\"}', '2026-11-19 20:45:37', NULL),
('c40728c4-df72-488b-b7a3-f4e795648a29', NULL, 'LOGIN_FAILED', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"account_inactive\"}', '2026-11-18 17:18:53', NULL),
('c44b38c4-123b-43d7-af28-c806cbb61c9f', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'EVIDENCE_UPLOADED', 'evidence', 'ceca4c51-3cb3-4977-b5e8-f869134ef2bc', 'null', '{\"assignment_id\": \"dbe6adff-ee4a-4c20-9248-4e9809906234\", \"file_name\": \"cert.pdf\", \"file_size\": 44}', '2026-11-25 18:19:30', NULL),
('c45667ca-e031-4916-b4a6-311bd8d3cea8', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', 'b761dab5-2551-4550-8b96-bbb944b4200f', 'null', '{\"email\": \"sibi@kambaa.in\", \"full_name\": \"Sibi\", \"role\": \"employee\", \"reporting_manager_id\": \"7f15959e-cb66-4e75-9d47-9fab74b256fc\", \"collaborating_employee_id\": null}', '2026-11-23 11:13:47', NULL),
('c4a7b1e2-0fc0-40f8-82cd-0ef724419da8', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"sibi@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:39', NULL),
('c4a85c40-2a27-4d21-9fa2-e0b076e1a074', NULL, 'LOGIN_SUCCESS', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 20:13:10', NULL),
('c4df53d5-8495-4088-8fe6-690bea0954d5', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:27:07', NULL),
('c4ebe64e-e321-4eeb-a970-519d14db76c5', '85870daa-273e-49bf-a92d-05dc484317d0', 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"Tech\", \"target\": \"FreshworksCX pathways\", \"created\": 2, \"skipped\": 1, \"users\": 3}', '2026-11-25 17:39:21', NULL),
('c55cfc33-bd29-4f9c-abb5-7ef7067cde57', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 13:28:51', NULL),
('c589ed54-619d-4dd4-b552-c5c374bd5616', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-26 10:05:45', NULL),
('c594700a-a253-4728-9dff-24f836b2dda9', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-06-20 17:05:07', NULL),
('c5a27cd5-4ff8-4f5b-8523-904d1683370d', NULL, 'LOGIN_SUCCESS', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 21:01:01', NULL),
('c5bd7299-93a7-4c9a-812d-74d4e6242e13', '85870daa-273e-49bf-a92d-05dc484317d0', 'ASSIGNMENT_CREATED', 'assignment', '3d7ed57b-3f85-4a8e-ab5d-cc8ec45d5e70', 'null', '{\"course_id\": \"e9fc2345-88fd-4170-b058-e7e80622a8bc\", \"user_id\": \"9633ec5d-c723-4088-afb4-0c194c0adb67\", \"deadline\": \"2026-12-25\", \"reason\": \"AssignmentReason.mandatory_policy\"}', '2026-11-25 16:48:07', NULL),
('c5bdb82e-c71d-44b3-afb9-2c96e3978581', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', '829b9543-f1a3-4458-8b8b-4312f1c57082', 'null', '{\"email\": \"test.intern@kambaa.in\", \"full_name\": \"Test Intern One\", \"role\": \"intern\", \"reporting_manager_id\": \"581fca83-2e37-449d-a5f8-5aee5366cbe5\", \"collaborating_employee_id\": \"d94e67ea-056d-4203-90db-244e4b313d09\"}', '2026-11-23 10:48:07', NULL),
('c6b101bf-0095-4aec-bf75-3d1f27000e7f', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_ACTIVATED', 'profile', 'b761dab5-2551-4550-8b96-bbb944b4200f', '{\"is_active\": false}', '{\"is_active\": true}', '2026-11-23 11:16:48', NULL),
('c6dd54ec-acdc-4818-b53a-3c3914d0b710', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-06-20 17:04:53', NULL),
('c87e60ba-4c1b-42f4-a205-c2c4e61b7a67', NULL, 'COURSE_CREATED', 'course', '2866a158-2c95-4c15-8c25-19aa2db91d7c', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-BF3300)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-23 09:29:00', NULL),
('c8863a08-98a3-4a1d-b807-f7da93ee4eca', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-25 13:28:52', NULL),
('c899b23f-a41c-4048-930d-2ddf7e8a988c', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-21 17:46:42', NULL),
('c8a04c26-b422-469d-9ab4-ee579a159e1d', NULL, 'COURSE_CREATED', 'course', '6261cbce-60a0-401f-a082-264c398d2fb9', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-2A0FB7)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:25:11', NULL),
('c8d8ab48-9b55-4d73-9f86-b91a2a5d862e', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'ASSIGNMENT_COMPLETED_DIRECT', 'assignment', '0e324059-260a-4fde-9be4-3552b7b0a9e2', 'null', '{\"course_id\": \"69253ec6-4b51-4d03-9003-1e12f835b3c0\", \"user_id\": \"9633ec5d-c723-4088-afb4-0c194c0adb67\", \"status\": \"approved\", \"completed_at\": \"2026-11-25T12:51:25\", \"credits_awarded\": 15, \"evidence_required\": false}', '2026-11-25 18:21:25', NULL),
('c9999cc8-8cda-4bf8-8129-bc9c87821eb7', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 15:33:00', NULL),
('c9ebe7a8-78a7-4af9-bf38-c2183d553cc6', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-20 19:17:49', NULL),
('ca16ecd6-14e6-4161-961a-5f129921aa20', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', 'df2ba76a-b644-419e-8182-4d37da6ef008', '{\"scope_type\": \"team\", \"scope_value\": \"Tech\", \"year\": 2026}', 'null', '2026-11-25 13:12:47', NULL),
('ca1ab7b2-3753-437b-aeca-174ee8f40fb7', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-23 09:41:45', NULL),
('cbaac3b7-abaa-4816-aa22-1dfd1476395d', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:36', NULL),
('cc343111-60e0-4da8-83e4-3c41bc1c4dd9', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"full_name\": \"Dhanush R B\", \"role\": \"employee\", \"reporting_manager_id\": \"7f15959e-cb66-4e75-9d47-9fab74b256fc\", \"collaborating_employee_id\": null}', '2026-11-23 11:04:55', NULL),
('cc831fd7-d29d-4eb3-8ed9-24cf4b804e21', NULL, 'LOGIN_SUCCESS', 'auth', '94049710-a96b-425c-bec7-2f6e5cf5de92', 'null', '{\"email\": \"intern@demo-sgs.com\", \"roles\": [\"intern\"]}', '2026-11-19 20:13:13', NULL),
('cdb569b5-65be-4e3d-b2e8-f8309c7dd8ec', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:24:36', NULL),
('ceb0d2f6-2b3e-409a-b525-fb1d6f1f20b0', '85870daa-273e-49bf-a92d-05dc484317d0', 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"Tech\", \"target\": \"41620a0e-2a1e-447b-a61c-0d6d55d25b38\", \"created\": 1, \"skipped\": 0, \"users\": 1}', '2026-11-21 17:48:22', NULL),
('cec3810c-3bcd-4dfa-b741-32980478a3ac', NULL, 'LOGIN_SUCCESS', 'auth', '69697c8f-91be-44b5-b13d-023038ca4b8c', 'null', '{\"email\": \"manager2@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-19 20:13:06', NULL),
('cf5c51da-2ca7-4566-a4e7-e04d9fa0ede0', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', 'd81cc7ad-8cd9-43ce-8760-667f19aea955', 'null', '{\"email\": \"dhinakaran@kambaa.in\", \"full_name\": \"Dhinakaran\", \"role\": \"manager\", \"reporting_manager_id\": \"85870daa-273e-49bf-a92d-05dc484317d0\", \"collaborating_employee_id\": null}', '2026-11-23 11:11:28', NULL),
('d0ae492c-b268-485b-aae6-e5124e622bab', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-21 17:34:40', NULL),
('d0fc9334-1146-4388-9676-1d837f6eb0ec', NULL, 'COURSE_CREATED', 'course', '43bd1c95-52bb-4fc1-a411-92a1b1b3b84e', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-D5472F)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:25:56', NULL),
('d1045b03-51f9-4516-b1b7-3395372877f3', NULL, 'COURSE_CREATED', 'course', '2579cba0-cc90-40a0-ad00-1d41f267d26f', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-C14DB3)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-21 19:31:23', NULL);
INSERT INTO `audit_log` (`id`, `actor_id`, `action`, `entity_type`, `entity_id`, `before_data`, `after_data`, `created_at`, `ip_address`) VALUES
('d106e98f-7ca4-490b-aa2f-7603a8ce2a3c', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 17:10:39', NULL),
('d1570a61-f5fb-4b91-a675-f9340b1f9d43', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-21 19:29:25', NULL),
('d17d9af5-ee16-4d4f-b925-7e0049867341', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', 'eebbf7da-cab2-463e-b83a-7e5953b3df7b', '{\"scope_type\": \"individual\", \"scope_value\": \"d81cc7ad-8cd9-43ce-8760-667f19aea955\", \"year\": 2026}', 'null', '2026-11-25 13:12:47', NULL),
('d24905a9-b2cc-4afb-80b3-71cf712df50a', '85870daa-273e-49bf-a92d-05dc484317d0', 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"Tech\", \"target\": \"FreshworksCX pathways\", \"created\": 0, \"skipped\": 3, \"users\": 3}', '2026-11-25 17:36:01', NULL),
('d2526da9-de13-400e-8a73-33a9473aa509', NULL, 'LOGIN_FAILED', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"account_inactive\"}', '2026-11-19 18:09:42', NULL),
('d49f95ec-d459-4352-b6d5-73c2ca234cfb', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhinakaran@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-25 17:43:44', NULL),
('d4fa3c48-3955-4e32-a996-0d35e5c3adf4', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhinakaran@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-25 17:43:35', NULL),
('d5923b15-d078-458c-b14c-685cdf20e65d', NULL, 'LOGIN_SUCCESS', 'auth', '94049710-a96b-425c-bec7-2f6e5cf5de92', 'null', '{\"email\": \"intern@demo-sgs.com\", \"roles\": [\"intern\"]}', '2026-11-19 21:03:44', NULL),
('d5f91838-5ee7-4d12-b11c-b2fb394108ae', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', '6f5daa0f-da45-4ba4-8569-920d82ac0ff8', '{\"scope_type\": \"individual\", \"scope_value\": \"0234c989-c3e5-4a04-93d9-2c6edeb5265b\", \"year\": 2026}', 'null', '2026-11-25 17:42:18', NULL),
('d70dc754-7d28-4aa3-be01-7d49980bbfe1', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_PUBLISHED', 'course', 'a3078704-23ae-4d48-ac34-cb43b9a9c5c2', '{\"is_published\": false}', '{\"is_published\": true, \"name\": \"Zoho creator\"}', '2026-11-25 18:22:47', NULL),
('d77b1b49-8966-487f-8b4b-c129d05391da', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-25 15:34:18', NULL),
('d8357d37-450c-4c43-97ae-02d1b21d71de', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'ASSIGNMENT_CREATED', 'assignment', 'c384f998-75c0-40d2-ae4b-5a87d2958e27', 'null', '{\"course_id\": \"e9fc2345-88fd-4170-b058-e7e80622a8bc\", \"user_id\": \"b761dab5-2551-4550-8b96-bbb944b4200f\", \"deadline\": \"2026-11-30\", \"reason\": \"AssignmentReason.upskilling\"}', '2026-11-25 17:18:35', NULL),
('d883a3c8-7e8d-4e18-9852-6342d743e31e', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-18 15:29:40', NULL),
('d8a005c5-e933-42af-9163-8a1ff5f8bb8b', NULL, 'EVIDENCE_APPROVED', 'evidence', '9addccbe-982d-4d93-b8d1-7cc44a1df570', '{\"status\": \"pending\"}', '{\"status\": \"approved\", \"credits_awarded\": 15}', '2026-11-21 19:31:23', NULL),
('da21bacb-9d46-4a47-9860-250e73753558', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-25 16:06:07', NULL),
('dc4e9137-4bbd-492e-9cf1-6e3f3052954d', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_PUBLISHED', 'course', '60f5b546-e1a6-4592-b1f6-d2c899813b2f', '{\"is_published\": false}', '{\"is_published\": true, \"name\": \"E2E Certified Course c2addc\"}', '2026-11-25 18:21:24', NULL),
('dc537884-aa0b-4562-9a31-7afd5209ed9b', NULL, 'ASSIGNMENT_CREATED', 'assignment', 'bd3af50f-5465-420d-8c34-d8053cf8cf20', 'null', '{\"course_id\": \"41620a0e-2a1e-447b-a61c-0d6d55d25b38\", \"user_id\": \"b08c0d75-2126-4ff1-85a8-64152e4307fe\", \"deadline\": \"2030-01-01\", \"reason\": \"AssignmentReason.upskilling\"}', '2026-11-19 20:13:42', NULL),
('dc6e2483-c3ca-4665-ac2a-1334367230d7', NULL, 'LOGIN_SUCCESS', 'auth', '9eed5694-5623-4a34-a4ce-b98234df8b8a', 'null', '{\"email\": \"admin@demo-sgs.com\", \"roles\": [\"admin\"]}', '2026-11-20 18:51:32', NULL),
('dcbf9cf1-928f-401b-bc9c-21359ec84d09', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"franklin@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-24 18:41:32', NULL),
('dd4ea062-ddb4-47ca-a33a-4fc318efc4c6', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-23 16:42:14', NULL),
('def27e73-5d2c-448b-8dc8-cfc45dcdde54', '85870daa-273e-49bf-a92d-05dc484317d0', 'COURSE_CREATED', 'course', '69253ec6-4b51-4d03-9003-1e12f835b3c0', 'null', '{\"name\": \"E2E Direct Course b2e4e0\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-25 18:21:24', NULL),
('dfa71a65-1582-4721-a3f1-2d1ed6e20454', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-25 18:21:23', NULL),
('e06b4d8e-c3a4-4684-81bf-131b89dfa793', '85870daa-273e-49bf-a92d-05dc484317d0', 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"Sales\", \"target\": \"FreshworksCX pathways\", \"created\": 0, \"skipped\": 1, \"users\": 1}', '2026-11-25 17:36:18', NULL),
('e13295d8-413d-44c7-98d5-a13d77efd6f5', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-24 18:28:27', NULL),
('e2d0c0c3-7cfc-4856-8683-df48f693bb44', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 11:01:08', NULL),
('e307fe5a-0803-472c-a695-9df0fa49a62f', NULL, 'COURSE_CREATED', 'course', 'd311f172-64d4-4d20-a48c-de5d9dd5a990', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-C14DB3)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:31:23', NULL),
('e3316b44-52cf-49b1-9146-8ce35b8970e1', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 09:28:19', NULL),
('e332e705-b869-4841-bfb9-953e02edcab2', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 09:19:32', NULL),
('e492eca3-7ae9-4e62-b0b1-da34f6921af3', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 12:47:03', NULL),
('e6f768e3-d23a-4ebc-83b3-2be9784009b3', NULL, 'PATHWAY_ASSIGNED', 'pathway', '593487fc-2553-48ad-83e4-4815ea594f3d', 'null', '{\"user_id\": \"3ca6e64c-1521-4481-89c8-b1dce5199f64\", \"created\": 0, \"skipped\": 1}', '2026-11-21 18:06:23', NULL),
('e857de5e-fb56-434c-8224-3fe78d5de754', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-18 17:17:54', NULL),
('e8d31078-db52-43cc-afc2-9a122ec623b3', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-19 19:05:37', NULL),
('e8f9c9e2-415a-4766-92d7-296f05a87412', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"employee@demo-sgs.com\", \"reason\": \"invalid_credentials\"}', '2026-11-19 21:00:59', NULL),
('e922ee36-d456-40b7-b801-a5a20599ff2f', NULL, 'PATHWAY_ASSIGNED', 'pathway', '758e78dd-5677-4b58-9280-1e620bd1fa0d', 'null', '{\"user_id\": \"194a4eb1-5b88-4f60-aec4-cc792f7b7218\", \"created\": 2, \"skipped\": 0}', '2026-11-21 19:31:23', NULL),
('e947fc85-9082-45ca-9486-a4ac717b9952', NULL, 'LOGIN_SUCCESS', 'auth', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"email\": \"manager@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-21 16:03:28', NULL),
('ea3a9333-14d8-4b1a-b624-54ecc5cd90ce', NULL, 'LOGIN_SUCCESS', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\", \"roles\": [\"employee\"], \"mfa\": true}', '2026-11-19 21:18:41', NULL),
('eb1c3af8-1b82-4c7d-b4ca-2077c22ca3f4', NULL, 'PATHWAY_ASSIGNED', 'pathway', '06f59f6f-841a-4b26-97e2-3e5eb5761156', 'null', '{\"user_id\": \"194a4eb1-5b88-4f60-aec4-cc792f7b7218\", \"created\": 2, \"skipped\": 0}', '2026-11-21 19:27:20', NULL),
('ec001763-8c10-437a-9235-f1ff650cc8b0', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 13:38:57', NULL),
('ec6843d9-0f7e-4bc6-9236-6f04765c35e2', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"kavya@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-23 17:04:40', NULL),
('ed5f5597-bce5-4328-9161-46a8f9e4fda9', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'null', '{\"email\": \"sobika@kambaa.in\", \"full_name\": \"Sobika\", \"role\": \"intern\", \"reporting_manager_id\": \"cbdbd108-bdbf-4958-8062-841522cd5dd6\", \"collaborating_employee_id\": null}', '2026-11-23 11:15:20', NULL),
('ee292525-161b-4ccf-94ad-9eae11b5e269', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 12:25:28', NULL),
('eedbbb78-a34e-4e63-b2c7-7e173872b2df', '85870daa-273e-49bf-a92d-05dc484317d0', 'TEAM_ASSIGNMENT', 'assignment', NULL, 'null', '{\"team\": \"Tech\", \"target\": \"651d6cfd-87a1-4542-9a3e-64c22b857c84\", \"created\": 1, \"skipped\": 0, \"users\": 1}', '2026-11-21 17:50:45', NULL),
('efb8ba50-ded9-497c-9845-7aeeb6ccf8ec', NULL, 'LOGIN_SUCCESS', 'auth', '69697c8f-91be-44b5-b13d-023038ca4b8c', 'null', '{\"email\": \"manager2@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-19 20:19:12', NULL),
('efebf521-eed4-40e7-864b-4440258f6a11', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-24 18:41:28', NULL),
('f0fede39-d999-48dd-a960-7439a1c2c94e', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-25 13:28:25', NULL),
('f18d75b5-fa12-4d23-bfc0-6509ed6ef5b7', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-19 19:05:43', NULL),
('f3667462-5834-41b9-83f6-f19c710ed1f6', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 16:32:50', NULL),
('f37ac590-82d6-40bb-950f-7d4d75cea26d', NULL, 'COURSE_CREATED', 'course', 'a8bc063b-2996-4560-b18d-60844adf57a8', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-AE7CC5)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-21 19:27:08', NULL),
('f3c02cb7-3429-4e3e-b578-f3c36856ab53', '85870daa-273e-49bf-a92d-05dc484317d0', 'USER_CREATED', 'profile', '07cd86ab-ca14-4027-9cd8-39edbe35ba3a', 'null', '{\"email\": \"test.admin@kambaa.in\", \"full_name\": \"Test Admin Valid\", \"role\": \"admin\", \"reporting_manager_id\": null, \"collaborating_employee_id\": null}', '2026-11-23 10:48:05', NULL),
('f3e93b78-6a8a-40ae-9906-d3cbfe98641a', '85870daa-273e-49bf-a92d-05dc484317d0', 'ORG_CHART_REASSIGN', 'profile', '43fe9cc6-43fa-48e7-aad4-dccba27f046d', '{\"reporting_manager_id\": \"60a4d4b2-2edb-4b16-865b-699a3a80bd4e\", \"old_manager_name\": \"Chart Manager Alpha\"}', '{\"reporting_manager_id\": \"e8ed6431-e731-4b19-91e4-b9a1c4e06689\", \"new_manager_name\": \"Chart Manager Beta\"}', '2026-11-23 12:47:06', '127.0.0.1'),
('f411e9a4-75a7-4834-a666-7a2bbf146c64', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 12:59:46', NULL),
('f4bdad9f-db80-4fb8-8b6e-cdec7090490e', NULL, 'LOGIN_SUCCESS', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\", \"roles\": [\"employee\"]}', '2026-11-19 21:18:26', NULL),
('f4fbc24f-3705-4fd1-bec3-3b91e25881cc', NULL, 'LOGIN_SUCCESS', 'auth', '94049710-a96b-425c-bec7-2f6e5cf5de92', 'null', '{\"email\": \"intern@demo-sgs.com\", \"roles\": [\"intern\"]}', '2026-11-19 21:01:36', NULL),
('f5ce1e99-9adf-4d72-8a64-b6a707618fad', NULL, 'LOGIN_SUCCESS', 'auth', '69697c8f-91be-44b5-b13d-023038ca4b8c', 'null', '{\"email\": \"manager2@demo-sgs.com\", \"roles\": [\"manager\"]}', '2026-11-19 21:05:28', NULL),
('f607bdcc-777a-41d7-8bbc-e74d9cf06b3e', '85870daa-273e-49bf-a92d-05dc484317d0', 'ORG_CHART_REASSIGN', 'profile', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', '{\"reporting_manager_id\": \"d81cc7ad-8cd9-43ce-8760-667f19aea955\", \"old_manager_name\": \"Dhinakaran\"}', '{\"reporting_manager_id\": \"cbdbd108-bdbf-4958-8062-841522cd5dd6\", \"new_manager_name\": \"Priyanka\"}', '2026-11-23 13:13:14', '127.0.0.1'),
('f63d146c-85c0-4823-8a03-271c9f3489d0', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:26:40', NULL),
('f6ad5290-b592-4d2d-b4d1-1bb587496b7f', 'b761dab5-2551-4550-8b96-bbb944b4200f', 'LOGIN_SUCCESS', 'auth', 'b761dab5-2551-4550-8b96-bbb944b4200f', 'null', '{\"email\": \"sibi@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-23 16:42:28', NULL),
('f7361c1a-ba08-40d3-8ba0-8573e6c91ccc', '85870daa-273e-49bf-a92d-05dc484317d0', 'BADGES_AWARDED', 'user', '633d704b-ebb5-4521-b2e7-2ce530308ed7', 'null', '{\"badges\": [\"Credit Earner\", \"First Steps\"]}', '2026-11-23 09:47:47', NULL),
('f77f4572-8bf8-468f-bab7-755d89b63c31', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'LOGIN_SUCCESS', 'auth', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'null', '{\"email\": \"sobika@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-25 11:55:38', NULL),
('f7b2ea89-79db-4cd4-95e5-1f08d3730361', NULL, 'LOGIN_SUCCESS', 'auth', '1255c91d-f17f-446b-836d-bf26830b7588', 'null', '{\"email\": \"jagan@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-23 09:28:59', NULL),
('f8146097-a8d3-470d-851e-05d42f1450f4', NULL, 'EVIDENCE_UPLOADED', 'evidence', 'c509af6f-4de9-4a90-a908-6473c297a145', 'null', '{\"assignment_id\": \"4dcce8ae-05ac-437a-9ec7-1a517f0eef67\", \"file_name\": \"evil.pdf\", \"file_size\": 502}', '2026-11-19 20:19:28', NULL),
('f829b80e-ae43-4d49-b69d-392a78e7b1a2', '85870daa-273e-49bf-a92d-05dc484317d0', 'CREDIT_TARGET_DELETED', 'credit_target', 'c80dbe5d-85cd-4a65-b5b8-e39be80c5319', '{\"scope_type\": \"team\", \"scope_value\": \"Tech\", \"year\": 2026}', 'null', '2026-11-25 13:28:18', NULL),
('f87032b6-dbb9-4c93-a5c3-fc66675c2bd1', NULL, 'COURSE_CREATED', 'course', '3ff83f1d-0f61-4c10-9b5a-a33adfb0092f', 'null', '{\"name\": \"Cloud Deployment Patterns (SKILL-REDIS-F4E28B)\", \"fixed_credits\": 10, \"course_category\": \"CourseCategory.external_certification\"}', '2026-11-21 19:29:25', NULL),
('f92923f1-8a0a-46e7-950f-cda589d44c2e', '85870daa-273e-49bf-a92d-05dc484317d0', 'LOGIN_SUCCESS', 'auth', '85870daa-273e-49bf-a92d-05dc484317d0', 'null', '{\"email\": \"kavya@kambaa.in\", \"roles\": [\"admin\"]}', '2026-11-25 13:28:01', NULL),
('f9842a64-a007-4ac6-b9fc-6b4d633d2841', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'LOGIN_SUCCESS', 'auth', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'null', '{\"email\": \"franklin@kambaa.in\", \"roles\": [\"manager\"]}', '2026-11-25 15:34:18', NULL),
('fa943339-91ff-4615-ab10-6b8506e65b40', NULL, 'LOGIN_SUCCESS', 'auth', '3ca6e64c-1521-4481-89c8-b1dce5199f64', 'null', '{\"email\": \"intern2@demo-sgs.com\", \"roles\": [\"intern\"]}', '2026-11-19 21:08:33', NULL),
('fc62763c-d129-446c-a67f-1f4b33350f1f', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'LOGIN_SUCCESS', 'auth', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'null', '{\"email\": \"franklin@kambaa.in\", \"roles\": [\"manager\"]}', '2026-11-25 15:35:37', NULL),
('fccc43e9-5362-45f0-b081-0d842775dc27', NULL, 'COURSE_CREATED', 'course', 'cee6a363-6e93-488c-bfd7-93723433cc52', 'null', '{\"name\": \"High Performance Microservices (SKILL-REDIS-D5472F)\", \"fixed_credits\": 15, \"course_category\": \"CourseCategory.internal\"}', '2026-11-21 19:25:56', NULL),
('fcecbe43-943b-42a2-ba81-93f9165feac6', NULL, 'LOGIN_FAILED', 'auth', NULL, 'null', '{\"email\": \"jagan@kambaa.in\", \"reason\": \"invalid_credentials\"}', '2026-11-18 17:17:01', NULL),
('fe256918-bd36-4d3e-b009-bc10c85b4ce4', NULL, 'LOGIN_SUCCESS', 'auth', '3ca6e64c-1521-4481-89c8-b1dce5199f64', 'null', '{\"email\": \"intern2@demo-sgs.com\", \"roles\": [\"intern\"]}', '2026-11-19 20:12:10', NULL),
('fe7d53cf-945c-4207-8afd-703115cc7f38', NULL, 'LOGIN_SUCCESS', 'auth', '194a4eb1-5b88-4f60-aec4-cc792f7b7218', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"intern\"]}', '2026-11-21 19:24:36', NULL),
('fe814103-fba2-41dc-afa6-449a4db219ec', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'LOGIN_SUCCESS', 'auth', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'null', '{\"email\": \"dhanush.rb@kambaa.in\", \"roles\": [\"employee\"]}', '2026-11-24 18:45:43', NULL),
('ff5cd41b-f094-43c1-b763-dab0264fe632', NULL, 'LOGIN_SUCCESS', 'auth', '7660201a-cc2d-4bd9-8bf5-28d6f0684202', 'null', '{\"email\": \"employee2@demo-sgs.com\", \"roles\": [\"employee\"], \"mfa\": true}', '2026-11-19 21:18:34', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `badges`
--

CREATE TABLE `badges` (
  `id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `icon` varchar(50) NOT NULL DEFAULT '?',
  `criteria_type` enum('credits','completions','streak','skill','custom') NOT NULL,
  `criteria_value` int(11) NOT NULL DEFAULT 0,
  `tier` enum('bronze','silver','gold','platinum') NOT NULL DEFAULT 'bronze',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `badges`
--

INSERT INTO `badges` (`id`, `name`, `description`, `icon`, `criteria_type`, `criteria_value`, `tier`, `is_active`, `created_by`, `created_at`) VALUES
('ed3a6405-8edd-44ae-a685-1d0e372f4e65', 'Cloud Pioneer', 'Awarded for achieving 50 learning credits in cloud technologies.', '🎓', 'credits', 50, 'silver', 1, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 15:59:05');

-- --------------------------------------------------------

--
-- Table structure for table `competency_matrix`
--

CREATE TABLE `competency_matrix` (
  `id` char(36) NOT NULL,
  `role` varchar(100) NOT NULL,
  `skill_name` varchar(255) NOT NULL,
  `required_level` int(11) NOT NULL DEFAULT 1,
  `weightage` decimal(5,2) NOT NULL DEFAULT 1.00,
  `created_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `courses`
--

CREATE TABLE `courses` (
  `id` char(36) NOT NULL,
  `name` varchar(500) NOT NULL,
  `description` text DEFAULT NULL,
  `course_category` enum('internal','external_certification') NOT NULL DEFAULT 'internal',
  `course_type` enum('mandatory','role_mandatory','recommended','optional') NOT NULL DEFAULT 'optional',
  `duration_days` int(11) NOT NULL DEFAULT 1,
  `applicable_year` int(11) NOT NULL DEFAULT year(curdate()),
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `is_published` tinyint(1) NOT NULL DEFAULT 0,
  `fixed_credits` int(11) NOT NULL DEFAULT 0,
  `skill_family` varchar(255) DEFAULT NULL,
  `skill_category` varchar(255) DEFAULT NULL,
  `skill_level` varchar(100) DEFAULT NULL,
  `provider_name` varchar(500) DEFAULT NULL,
  `provider_link` varchar(1000) DEFAULT NULL,
  `certification_code` varchar(255) DEFAULT NULL,
  `certificate_required` tinyint(1) NOT NULL DEFAULT 1,
  `certification_validity_months` int(11) DEFAULT NULL,
  `is_client_required` tinyint(1) NOT NULL DEFAULT 0,
  `client_name` varchar(500) DEFAULT NULL,
  `project_code` varchar(255) DEFAULT NULL,
  `created_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ;

--
-- Dumping data for table `courses`
--

INSERT INTO `courses` (`id`, `name`, `description`, `course_category`, `course_type`, `duration_days`, `applicable_year`, `is_active`, `is_published`, `fixed_credits`, `skill_family`, `skill_category`, `skill_level`, `provider_name`, `provider_link`, `certification_code`, `certificate_required`, `certification_validity_months`, `is_client_required`, `client_name`, `project_code`, `created_by`, `created_at`, `updated_at`) VALUES
('a3078704-23ae-4d48-ac34-cb43b9a9c5c2', 'Zoho creator', 'Zoho creator', 'external_certification', 'recommended', 10, 2026, 1, 1, 50, NULL, NULL, NULL, 'Zoho', NULL, NULL, 1, NULL, 1, 'AMPS', NULL, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 18:21:10', '2026-11-25 18:22:47'),
('e9fc2345-88fd-4170-b058-e7e80622a8bc', 'Freshworks Partners Certified Solution Engineer', 'Freshworks curriculam', 'internal', 'mandatory', 7, 2026, 1, 1, 100, NULL, NULL, NULL, NULL, NULL, NULL, 1, NULL, 0, NULL, NULL, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 16:39:41', '2026-11-25 16:48:11');

-- --------------------------------------------------------

--
-- Table structure for table `course_fees`
--

CREATE TABLE `course_fees` (
  `course_id` char(36) NOT NULL,
  `course_fee_amount` decimal(12,2) DEFAULT NULL,
  `currency` varchar(10) NOT NULL DEFAULT 'INR',
  `course_fee_paid_by_company` tinyint(1) NOT NULL DEFAULT 1,
  `purchase_status` enum('not_required','requested','approved','purchased','reimbursed') NOT NULL DEFAULT 'not_required',
  `vendor_invoice_ref` varchar(255) DEFAULT NULL,
  `payment_ref` varchar(255) DEFAULT NULL,
  `updated_by` char(36) DEFAULT NULL,
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `course_fees`
--

INSERT INTO `course_fees` (`course_id`, `course_fee_amount`, `currency`, `course_fee_paid_by_company`, `purchase_status`, `vendor_invoice_ref`, `payment_ref`, `updated_by`, `updated_at`) VALUES
('a3078704-23ae-4d48-ac34-cb43b9a9c5c2', 20000.00, 'INR', 1, 'approved', NULL, NULL, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 18:21:10'),
('e9fc2345-88fd-4170-b058-e7e80622a8bc', NULL, 'INR', 1, 'not_required', NULL, NULL, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 16:39:41');

-- --------------------------------------------------------

--
-- Table structure for table `course_prerequisites`
--

CREATE TABLE `course_prerequisites` (
  `id` char(36) NOT NULL,
  `course_id` char(36) NOT NULL,
  `prerequisite_course_id` char(36) NOT NULL,
  `is_mandatory` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `course_skill_map`
--

CREATE TABLE `course_skill_map` (
  `id` char(36) NOT NULL,
  `course_id` char(36) NOT NULL,
  `skill_id` char(36) DEFAULT NULL,
  `skill_name` varchar(255) NOT NULL,
  `level_gain` int(11) NOT NULL DEFAULT 1,
  `weightage` decimal(5,2) NOT NULL DEFAULT 1.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `course_skill_map`
--

INSERT INTO `course_skill_map` (`id`, `course_id`, `skill_id`, `skill_name`, `level_gain`, `weightage`) VALUES
('92faf7d1-a970-4df0-a514-38d00a82f8ac', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', '0d0ba74c-3caf-4f3f-b8ae-91da78a45fc9', 'AI Agent for Customer Service | Partners', 3, 1.00),
('b409b98f-1c30-4e84-a502-4e081f6e3ea5', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', 'eb481fe7-7c29-4bad-9e87-986377542938', 'Freshdesk Omni Overview | Partners', 1, 1.00),
('c6e3127a-a632-4bcc-aaae-82e735fb54f5', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', '5ee2becb-9f2c-48a0-8857-e6a2d3151f16', 'Taking a Value Driven Approach Video | Partners', 2, 1.00);

-- --------------------------------------------------------

--
-- Table structure for table `credit_ledger`
--

CREATE TABLE `credit_ledger` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `course_id` char(36) DEFAULT NULL,
  `assignment_id` char(36) DEFAULT NULL,
  `credits` int(11) NOT NULL,
  `txn_type` enum('award','reset','expire','adjustment') NOT NULL,
  `year` int(11) NOT NULL DEFAULT year(curdate()),
  `note` text DEFAULT NULL,
  `created_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `credit_ledger`
--

INSERT INTO `credit_ledger` (`id`, `user_id`, `course_id`, `assignment_id`, `credits`, `txn_type`, `year`, `note`, `created_by`, `created_at`) VALUES
('1b1e1234-38d8-4933-830b-8442db35d399', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', '3d7ed57b-3f85-4a8e-ab5d-cc8ec45d5e70', 100, 'award', 2026, 'Credits awarded for completion of course: Freshworks Partners Certified Solution Engineer', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '2026-11-25 16:57:31'),
('a7e53a8d-0791-4ddf-8666-208a15ac5ea4', '9633ec5d-c723-4088-afb4-0c194c0adb67', NULL, NULL, 30, 'award', 2026, 'Credits awarded for completion of course: E2E Certified Course c2addc', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 18:21:25'),
('b32a22fb-1ddf-40af-8ea4-f600ca1541bd', '9633ec5d-c723-4088-afb4-0c194c0adb67', NULL, NULL, 15, 'award', 2026, 'Credits awarded for completion of course (no evidence required): E2E Direct Course b2e4e0', '9633ec5d-c723-4088-afb4-0c194c0adb67', '2026-11-25 18:21:25'),
('f0425e99-3e14-490c-8b14-83e0a03bd4e1', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', 'dbe6adff-ee4a-4c20-9248-4e9809906234', 100, 'award', 2026, 'Credits awarded for completion of course: Freshworks Partners Certified Solution Engineer', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 18:19:42'),
('fa53619d-878b-4f2b-b84c-a67eb3fc8e08', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'a3078704-23ae-4d48-ac34-cb43b9a9c5c2', '5ef72461-f801-4b8d-af6d-1c36b49b78ea', 50, 'award', 2026, 'Credits awarded for completion of course: Zoho creator', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 18:36:04');

-- --------------------------------------------------------

--
-- Table structure for table `credit_targets`
--

CREATE TABLE `credit_targets` (
  `id` char(36) NOT NULL,
  `scope_type` varchar(50) NOT NULL,
  `scope_value` varchar(255) DEFAULT NULL,
  `year` int(11) NOT NULL,
  `target_credits` int(11) NOT NULL,
  `created_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `period` varchar(20) NOT NULL DEFAULT 'annual'
) ;

--
-- Dumping data for table `credit_targets`
--

INSERT INTO `credit_targets` (`id`, `scope_type`, `scope_value`, `year`, `target_credits`, `created_by`, `created_at`, `period`) VALUES
('0af2470a-fb92-4c96-80e3-1a84d5cd30eb', 'individual', '9633ec5d-c723-4088-afb4-0c194c0adb67', 2026, 100, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 15:43:42', 'Q4'),
('2061e24a-11de-4ab4-b4ec-7c4df1a74b56', 'individual', '9633ec5d-c723-4088-afb4-0c194c0adb67', 2026, 190, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 13:51:06', 'annual'),
('5a552dc5-e5b9-49a1-afe1-69c883cff1e5', 'team', 'Tech', 2026, 500, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 15:43:42', 'Q4'),
('b10d1b44-7275-41f7-b90e-94d82bb3d10a', 'individual', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 2026, 50, '7f15959e-cb66-4e75-9d47-9fab74b256fc', '2026-11-25 15:43:43', 'Q4'),
('d23b5cbb-29ba-4e91-8ca1-2471fdbb9ef7', 'team', 'Tech', 2026, 500, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 13:28:51', 'annual'),
('edb0a779-c5ed-44cf-86aa-95f472c0ba42', 'team', 'DM', 2026, 50, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 13:53:44', 'annual'),
('f18b2854-c43f-4a3c-bf9a-7ca6b51bd191', 'team', 'AI', 2026, 50, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 15:49:16', 'Q1');

-- --------------------------------------------------------

--
-- Table structure for table `departments`
--

CREATE TABLE `departments` (
  `id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `head_id` char(36) DEFAULT NULL,
  `parent_id` char(36) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `email_automation_rules`
--

CREATE TABLE `email_automation_rules` (
  `id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `event_trigger` varchar(100) NOT NULL,
  `template_id` char(36) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `description` varchar(500) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `email_automation_rules`
--

INSERT INTO `email_automation_rules` (`id`, `name`, `event_trigger`, `template_id`, `is_active`, `description`, `created_at`, `updated_at`) VALUES
('27220c4f-a586-445c-bf79-3cb07f311a4b', 'Upcoming Deadline (3 Days)', 'deadline_reminder_3d', NULL, 1, 'Triggered automatically when a course deadline is 3 days away.', '2026-11-23 17:53:46', '2026-11-23 18:05:36'),
('79383b41-28cb-4349-8f6d-432bdcba1b0e', 'Evidence Approved & Credits Awarded', 'evidence_approved', NULL, 1, 'Triggered when a reviewer approves submitted evidence and awards credits.', '2026-11-23 17:53:46', '2026-11-23 17:53:46'),
('8d3bd65c-403a-4f8f-ab6c-587a515ed021', 'Overdue Course Alert', 'assignment_overdue', NULL, 1, 'Triggered when a course assignment passes its deadline without submission.', '2026-11-23 17:53:46', '2026-11-23 17:53:46'),
('baa71f8b-9a47-40fc-ba7a-da1bf8c9d62f', 'Asset Allocation Notification', 'asset_assigned', NULL, 1, 'Triggered when an IT asset is allocated to an employee or intern.', '2026-11-23 17:53:46', '2026-11-23 17:53:46'),
('c0122903-d7c9-42b7-a7fa-39cb2757dfd3', 'Badge Level Achieved', 'badge_awarded', NULL, 1, 'Triggered when an employee reaches a credit milestone and earns a new badge.', '2026-11-23 17:53:46', '2026-11-23 17:53:46'),
('ee2ec74f-13c1-4a56-b6e4-2c269b94e79a', 'Evidence Rejected Feedback', 'evidence_rejected', NULL, 1, 'Triggered when submitted evidence is rejected with reviewer feedback.', '2026-11-23 17:53:46', '2026-11-23 17:53:46'),
('f2817762-c4bc-49e6-84ce-27d7045f9227', 'Course Assignment Notification', 'assignment_allocated', NULL, 1, 'Triggered immediately when a manager or admin assigns a course to an employee.', '2026-11-23 17:53:46', '2026-11-23 17:53:46'),
('fe17d636-97bd-4a2c-b424-5a4342c83d17', 'Urgent Deadline (1 Day)', 'deadline_reminder_1d', NULL, 1, 'Triggered automatically 24 hours before course deadline expires.', '2026-11-23 17:53:46', '2026-11-23 17:53:46');

-- --------------------------------------------------------

--
-- Table structure for table `email_campaigns`
--

CREATE TABLE `email_campaigns` (
  `id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `subject` varchar(500) NOT NULL,
  `template_id` char(36) DEFAULT NULL,
  `body_html` mediumtext NOT NULL,
  `recipient_type` varchar(50) NOT NULL DEFAULT 'all',
  `recipient_filter` text DEFAULT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'draft',
  `scheduled_at` datetime DEFAULT NULL,
  `sent_at` datetime DEFAULT NULL,
  `total_recipients` int(11) NOT NULL DEFAULT 0,
  `sent_count` int(11) NOT NULL DEFAULT 0,
  `delivered_count` int(11) NOT NULL DEFAULT 0,
  `opened_count` int(11) NOT NULL DEFAULT 0,
  `clicked_count` int(11) NOT NULL DEFAULT 0,
  `failed_count` int(11) NOT NULL DEFAULT 0,
  `bounced_count` int(11) NOT NULL DEFAULT 0,
  `created_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `email_campaigns`
--

INSERT INTO `email_campaigns` (`id`, `name`, `subject`, `template_id`, `body_html`, `recipient_type`, `recipient_filter`, `status`, `scheduled_at`, `sent_at`, `total_recipients`, `sent_count`, `delivered_count`, `opened_count`, `clicked_count`, `failed_count`, `bounced_count`, `created_by`, `created_at`, `updated_at`) VALUES
('472c4257-f210-4fa6-8d5d-c79e8fc56ccd', 'sample', 'sample', 'ba7039f1-733a-4f26-ae90-8d333d8cac53', 'smaple {{user_email}} ', 'custom', '[\"dhanush.rb@gmail.com\"]', 'sent', '2026-11-23 13:01:00', '2026-11-23 13:02:06', 1, 0, 0, 1, 0, 0, 0, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-23 18:31:52', '2026-11-23 18:34:01');

-- --------------------------------------------------------

--
-- Table structure for table `email_log`
--

CREATE TABLE `email_log` (
  `id` char(36) NOT NULL,
  `recipient_email` varchar(255) NOT NULL,
  `recipient_id` char(36) DEFAULT NULL,
  `campaign_id` char(36) DEFAULT NULL,
  `template_id` char(36) DEFAULT NULL,
  `event_type` varchar(100) NOT NULL,
  `entity_id` varchar(255) DEFAULT NULL,
  `subject` varchar(500) NOT NULL,
  `body_html` mediumtext DEFAULT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'queued',
  `error_message` text DEFAULT NULL,
  `sent_at` datetime DEFAULT NULL,
  `opened_at` datetime DEFAULT NULL,
  `clicked_at` datetime DEFAULT NULL,
  `retry_count` int(11) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `email_log`
--

INSERT INTO `email_log` (`id`, `recipient_email`, `recipient_id`, `campaign_id`, `template_id`, `event_type`, `entity_id`, `subject`, `body_html`, `status`, `error_message`, `sent_at`, `opened_at`, `clicked_at`, `retry_count`, `created_at`) VALUES
('00a2e1b8-01f2-49fe-a626-cf1e8cb1f5b3', 'dhanush.rb@kambaa.in', NULL, NULL, NULL, 'assignment_allocated', 'faf64af7-19e8-49d6-a9b9-e73dec4463eb', 'New Course Assignment: Cloud Deployment Patterns (SKILL-REDIS-C14DB3)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 19:31:23'),
('03f8ae58-cba7-489a-bca3-cd6c004f6c90', 'manager@demo-sgs.com', NULL, NULL, NULL, 'assignment_allocated', '0a68a466-8c3b-4b4c-ace6-7ad9ff0f9c86', 'New Course Assignment: Cloud Deployment Patterns (SKILL-REDIS-196DAF)', NULL, 'queued', NULL, NULL, '2026-11-23 12:35:08', NULL, 0, '2026-11-23 09:47:47'),
('051f4b57-fdba-4046-bc96-52bad535fa78', 'dhinakaran@kambaa.in', 'd81cc7ad-8cd9-43ce-8760-667f19aea955', NULL, NULL, 'assignment_allocated', '2b1fa378-4f79-4134-abe2-8d9e756ca27b', 'New Course Assignment: Temporary Test Course for Deletion', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Course Assignment</h3>\n  \n<p>Hi <strong>Dhinakaran</strong>,</p>\n<p>You have been assigned a new course by <strong>Kavya</strong>.</p>\n<table style=\"border-collapse:collapse;width:100%;margin:16px 0;\">\n  <tr><td style=\"padding:8px;background:#eff6ff;font-weight:bold;width:140px;\">Course</td>\n      <td style=\"padding:8px;background:#eff6ff;\">Temporary Test Course for Deletion</td></tr>\n  <tr><td style=\"padding:8px;\">Type</td><td style=\"padding:8px;\">optional</td></tr>\n  <tr><td style=\"padding:8px;background:#eff6ff;\">Deadline</td>\n      <td style=\"padding:8px;background:#eff6ff;color:#dc2626;font-weight:bold;\">2026-12-10</td></tr>\n</table>\n<p>Please log in to the SGS portal, complete the course, and upload your evidence before the deadline.</p>\n<p><a href=\"#\" style=\"background:#1d4ed8;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;display:inline-block;\">Open SGS Portal</a></p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/051f4b57-fdba-4046-bc96-52bad535fa78\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 12:25:29'),
('06fd3970-c73e-4b88-884c-6ce67f58fa60', 'employee@demo-sgs.com', NULL, NULL, NULL, 'assignment_allocated', 'bd3af50f-5465-420d-8c34-d8053cf8cf20', 'New Course Assignment: Sample@2', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 20:13:42'),
('09329358-61aa-4a8f-aeca-8461cc3c5484', 'venki@kambaa.in', NULL, NULL, NULL, 'assignment_allocated', '38883a55-8ef0-4698-aa42-91d9b8c3d070', 'New Course Assignment: Sample@2', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-20 19:25:22'),
('18ca67a7-7d7c-4837-af8c-c12b36101f59', 'employee@demo-sgs.com', NULL, NULL, NULL, 'evidence_confirmation', 'c509af6f-4de9-4a90-a908-6473c297a145', 'Evidence Submitted: Python Basics', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 20:19:28'),
('19bd3745-eca1-4eb4-9852-6fb7d394274a', 'franklin@kambaa.in', NULL, NULL, NULL, 'manager_escalation', 'faf64af7-19e8-49d6-a9b9-e73dec4463eb:manager', 'Escalation: Dhanush overdue on Cloud Deployment Patterns (SKILL-REDIS-C14DB3)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-23 09:08:38'),
('1a2ed0eb-33eb-4b1c-a18c-596a73bc3d73', 'sibi@kambaa.in', 'b761dab5-2551-4550-8b96-bbb944b4200f', NULL, NULL, 'assignment_allocated', 'c384f998-75c0-40d2-ae4b-5a87d2958e27', 'New Course Assignment: Freshworks Partners Certified Solution Engineer', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Course Assignment</h3>\n  \n<p>Hi <strong>Sibi</strong>,</p>\n<p>You have been assigned a new course by <strong>Franklin</strong>.</p>\n<table style=\"border-collapse:collapse;width:100%;margin:16px 0;\">\n  <tr><td style=\"padding:8px;background:#eff6ff;font-weight:bold;width:140px;\">Course</td>\n      <td style=\"padding:8px;background:#eff6ff;\">Freshworks Partners Certified Solution Engineer</td></tr>\n  <tr><td style=\"padding:8px;\">Type</td><td style=\"padding:8px;\">mandatory</td></tr>\n  <tr><td style=\"padding:8px;background:#eff6ff;\">Deadline</td>\n      <td style=\"padding:8px;background:#eff6ff;color:#dc2626;font-weight:bold;\">2026-11-30</td></tr>\n</table>\n<p>Please log in to the SGS portal, complete the course, and upload your evidence before the deadline.</p>\n<p><a href=\"#\" style=\"background:#1d4ed8;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;display:inline-block;\">Open SGS Portal</a></p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/1a2ed0eb-33eb-4b1c-a18c-596a73bc3d73\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 17:18:35'),
('1cf4dcd5-be47-4a63-81bd-8f7f8f652a2b', 'manager2@demo-sgs.com', NULL, NULL, NULL, 'assignment_allocated', 'b9efcdf1-089e-4d5a-899f-c90979671ebb', 'New Course Assignment: Sample@2', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 17:12:09'),
('1f7e907c-a619-4455-9c03-c6d651148c71', 'franklin@kambaa.in', '7f15959e-cb66-4e75-9d47-9fab74b256fc', NULL, NULL, 'evidence_confirmation', '54c35516-6204-4565-82ed-3fe1fa829027', 'Evidence Submitted: Zoho creator', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Evidence Submitted</h3>\n  \n<p>Hi <strong>Franklin</strong>,</p>\n<p>Your evidence for <strong>Zoho creator</strong> has been successfully submitted and is now pending review.</p>\n<p>You will receive another notification once your submission has been reviewed.</p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/1f7e907c-a619-4455-9c03-c6d651148c71\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 18:33:25'),
('2186703d-90f6-4a4b-a238-be2c7893c79c', 'dhanush.rb@kambaa.in', NULL, NULL, NULL, 'approval_completion', '9addccbe-982d-4d93-b8d1-7cc44a1df570', 'Course Completed: High Performance Microservices (SKILL-REDIS-C14DB3) — 15 credits awarded', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 19:31:23'),
('2226dcbf-0224-4751-92d1-077a22375994', 'franklin@kambaa.in', '7f15959e-cb66-4e75-9d47-9fab74b256fc', NULL, NULL, 'evidence_rejected', '54c35516-6204-4565-82ed-3fe1fa829027', 'Evidence Rejected: Zoho creator — Action Required', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Evidence Rejected</h3>\n  \n<p>Hi <strong>Franklin</strong>,</p>\n<p>Your evidence submission for <strong>Zoho creator</strong> has been reviewed by <strong>Kavya</strong> and was not approved.</p>\n<div style=\"background:#fef2f2;border-left:4px solid #dc2626;padding:12px 16px;margin:16px 0;border-radius:4px;\">\n  <strong>Reason:</strong> This is not valid certificate\n</div>\n<p>Please review the feedback, make the necessary corrections, and re-upload your evidence.</p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/2226dcbf-0224-4751-92d1-077a22375994\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 18:34:20'),
('297d34b2-48be-44e9-afe0-83a8bbe0e8b9', 'dhanush.rb@kambaa.in', NULL, NULL, NULL, 'evidence_confirmation', 'a255a3cc-55c8-4c67-b192-21529b8bbe56', 'Evidence Submitted: High Performance Microservices (SKILL-REDIS-F4E28B)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 19:29:26'),
('316aa473-8d18-4482-8b32-89cf161661a9', 'employee@demo-sgs.com', NULL, NULL, NULL, 'approval_completion', '760ae98d-a8d7-43db-a44a-09a37e76f9a4', 'Course Completed: Python Basics — 5 credits awarded', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 18:54:50'),
('36965df2-bc12-4d64-9a48-dd39dd03f3a0', 'jagan@kambaa.in', NULL, NULL, NULL, 'admin_escalation', '9dd52aa8-371f-4102-b463-d3dec881994d:admin:1255c91d-f17f-446b-836d-bf26830b7588', '[SGS Escalation] Escalation: Franklin overdue on sample', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-18 16:25:18'),
('3a7cdbf9-e4c6-4632-b8ba-5d1b262cf98c', 'dhanush.rb@kambaa.in', '9633ec5d-c723-4088-afb4-0c194c0adb67', NULL, NULL, 'approval_completion', 'd2a4f603-5ac5-4633-a9f6-9c4a3adae880', 'Course Completed: E2E Certified Course c2addc — 30 credits awarded', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">🎉 Course Completed</h3>\n  \n<p>Hi <strong>Dhanush R B</strong>,</p>\n<p>Congratulations! Your evidence for <strong>E2E Certified Course c2addc</strong> has been approved by <strong>Kavya</strong>.</p>\n<table style=\"border-collapse:collapse;width:100%;margin:16px 0;\">\n  <tr><td style=\"padding:8px;background:#f0fdf4;font-weight:bold;width:140px;\">Course</td>\n      <td style=\"padding:8px;background:#f0fdf4;\">E2E Certified Course c2addc</td></tr>\n  <tr><td style=\"padding:8px;background:#f0fdf4;\">Credits Awarded</td>\n      <td style=\"padding:8px;background:#f0fdf4;color:#16a34a;font-weight:bold;\">+30</td></tr>\n</table>\n<p>Your credit balance has been updated. Keep up the great work!</p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/3a7cdbf9-e4c6-4632-b8ba-5d1b262cf98c\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 18:21:25'),
('3e9f0911-d5b1-4b67-bd11-89b148fcd6e6', 'dhanush.rb@kambaa.in', NULL, NULL, NULL, 'evidence_confirmation', '1e6268e4-dc2b-48eb-ae2b-4e45a41e7680', 'Evidence Submitted: High Performance Microservices (SKILL-REDIS-BF3300)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-23 09:29:01'),
('46cfce90-3578-4e46-9041-22433f158e5c', 'employee2@demo-sgs.com', NULL, NULL, NULL, 'assignment_allocated', '5de878e9-1617-4c07-90fa-9e1d5cd3c5fc', 'New Course Assignment: Sample@2', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 20:13:37'),
('4c6afe93-92af-4194-bfb8-c3f82b26fda2', 'employee@demo-sgs.com', NULL, NULL, NULL, 'evidence_confirmation', '5fc8e585-8dfc-44d5-9429-1778590ee62f', 'Evidence Submitted: Sample@2', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 16:05:02'),
('5507612d-bf11-4a5a-a228-176d63dc3478', 'dhanush.rb@kambaa.in', NULL, NULL, NULL, 'assignment_allocated', '60321275-d732-4262-a0e3-5ba365c00e60', 'New Course Assignment: Cloud Deployment Patterns (SKILL-REDIS-BF3300)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-23 09:29:01'),
('5c2fee89-a21c-4076-9dca-e374b09e4fb5', 'dhanush.rb@kambaa.in', NULL, NULL, NULL, 'deadline_reminder', 'faf64af7-19e8-49d6-a9b9-e73dec4463eb:1', '🔴 Urgent: Cloud Deployment Patterns (SKILL-REDIS-C14DB3) deadline in 1 day(s)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 19:31:38'),
('6284bf3e-fc3c-489b-83c8-efe8f93934b0', 'kavya@kambaa.in', '85870daa-273e-49bf-a92d-05dc484317d0', NULL, NULL, 'admin_escalation', '9dd52aa8-371f-4102-b463-d3dec881994d:admin:85870daa-273e-49bf-a92d-05dc484317d0', '[SGS Escalation] Escalation: Franklin overdue on sample', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-18 16:25:18'),
('62b5f4fb-c3c0-4a7b-87f5-22710313e894', 'dhanush.rb@kambaa.in', '9633ec5d-c723-4088-afb4-0c194c0adb67', NULL, NULL, 'evidence_confirmation', 'f9e7e3c7-cd78-477d-b080-729db83dbc4c', 'Evidence Submitted: Freshworks Partners Certified Solution Engineer', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Evidence Submitted</h3>\n  \n<p>Hi <strong>Dhanush R B</strong>,</p>\n<p>Your evidence for <strong>Freshworks Partners Certified Solution Engineer</strong> has been successfully submitted and is now pending review.</p>\n<p>You will receive another notification once your submission has been reviewed.</p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/62b5f4fb-c3c0-4a7b-87f5-22710313e894\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 16:51:38'),
('63693b3c-930b-496d-9331-48f02fb3d81f', 'dhanush.rb@gmail.com', NULL, '472c4257-f210-4fa6-8d5d-c79e8fc56ccd', 'ba7039f1-733a-4f26-ae90-8d333d8cac53', 'campaign:472c4257-f210-4fa6-8d5d-c79e8fc56ccd', NULL, 'sample', 'smaple dhanush.rb@gmail.com <img src=\"http://localhost:8000/api/email/track/open/63693b3c-930b-496d-9331-48f02fb3d81f\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" />', 'queued', NULL, NULL, '2026-11-23 13:04:01', NULL, 0, '2026-11-23 18:32:06'),
('64a7e6df-d579-4823-a224-3f231695162e', 'employee@demo-sgs.com', NULL, NULL, NULL, 'approval_completion', '4a5018fd-6051-4282-bed6-3ffc7f02fcf0', 'Course Completed: your prior learning — 0 credits awarded', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 20:19:36'),
('67582665-1eb0-42af-a0df-7bb2a064ebe8', 'franklin@kambaa.in', '7f15959e-cb66-4e75-9d47-9fab74b256fc', NULL, NULL, 'approval_completion', '9d247951-b9f8-4fd4-a7c0-0c7edd749025', 'Course Completed: Zoho creator — 50 credits awarded', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">🎉 Course Completed</h3>\n  \n<p>Hi <strong>Franklin</strong>,</p>\n<p>Congratulations! Your evidence for <strong>Zoho creator</strong> has been approved by <strong>Kavya</strong>.</p>\n<table style=\"border-collapse:collapse;width:100%;margin:16px 0;\">\n  <tr><td style=\"padding:8px;background:#f0fdf4;font-weight:bold;width:140px;\">Course</td>\n      <td style=\"padding:8px;background:#f0fdf4;\">Zoho creator</td></tr>\n  <tr><td style=\"padding:8px;background:#f0fdf4;\">Credits Awarded</td>\n      <td style=\"padding:8px;background:#f0fdf4;color:#16a34a;font-weight:bold;\">+50</td></tr>\n</table>\n<p>Your credit balance has been updated. Keep up the great work!</p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/67582665-1eb0-42af-a0df-7bb2a064ebe8\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 18:36:04'),
('6851960f-f8dc-4c2d-8220-e12fed763ea6', 'dhanush.rb@kambaa.in', '9633ec5d-c723-4088-afb4-0c194c0adb67', NULL, NULL, 'assignment_allocated', 'ebb12538-365b-460e-b301-5939fd9a0ea8', 'New Course Assignment: E2E Certified Course c2addc', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Course Assignment</h3>\n  \n<p>Hi <strong>Dhanush R B</strong>,</p>\n<p>You have been assigned a new course by <strong>Kavya</strong>.</p>\n<table style=\"border-collapse:collapse;width:100%;margin:16px 0;\">\n  <tr><td style=\"padding:8px;background:#eff6ff;font-weight:bold;width:140px;\">Course</td>\n      <td style=\"padding:8px;background:#eff6ff;\">E2E Certified Course c2addc</td></tr>\n  <tr><td style=\"padding:8px;\">Type</td><td style=\"padding:8px;\">mandatory</td></tr>\n  <tr><td style=\"padding:8px;background:#eff6ff;\">Deadline</td>\n      <td style=\"padding:8px;background:#eff6ff;color:#dc2626;font-weight:bold;\">2026-12-31</td></tr>\n</table>\n<p>Please log in to the SGS portal, complete the course, and upload your evidence before the deadline.</p>\n<p><a href=\"#\" style=\"background:#1d4ed8;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;display:inline-block;\">Open SGS Portal</a></p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/6851960f-f8dc-4c2d-8220-e12fed763ea6\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 18:21:25'),
('695244ea-9fdf-4179-b7d4-befe6d864aad', 'employee2@demo-sgs.com', NULL, NULL, NULL, 'evidence_confirmation', 'd5af2403-57ad-4918-9127-9ee8f995382e', 'Evidence Submitted: Sample@2', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 16:01:54'),
('6b310135-9739-47be-977c-2b683bd79c69', 'dhinakaran@kambaa.in', 'd81cc7ad-8cd9-43ce-8760-667f19aea955', NULL, NULL, 'assignment_allocated', '58f101c6-77e1-4b53-acbf-d5ea4a9538ad', 'New Course Assignment: Temporary Test Course for Deletion', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Course Assignment</h3>\n  \n<p>Hi <strong>Dhinakaran</strong>,</p>\n<p>You have been assigned a new course by <strong>Kavya</strong>.</p>\n<table style=\"border-collapse:collapse;width:100%;margin:16px 0;\">\n  <tr><td style=\"padding:8px;background:#eff6ff;font-weight:bold;width:140px;\">Course</td>\n      <td style=\"padding:8px;background:#eff6ff;\">Temporary Test Course for Deletion</td></tr>\n  <tr><td style=\"padding:8px;\">Type</td><td style=\"padding:8px;\">optional</td></tr>\n  <tr><td style=\"padding:8px;background:#eff6ff;\">Deadline</td>\n      <td style=\"padding:8px;background:#eff6ff;color:#dc2626;font-weight:bold;\">2026-12-10</td></tr>\n</table>\n<p>Please log in to the SGS portal, complete the course, and upload your evidence before the deadline.</p>\n<p><a href=\"#\" style=\"background:#1d4ed8;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;display:inline-block;\">Open SGS Portal</a></p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/6b310135-9739-47be-977c-2b683bd79c69\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 12:25:29'),
('6f5a552b-0124-4315-8f5a-21088ffffe08', 'franklin@kambaa.in', '7f15959e-cb66-4e75-9d47-9fab74b256fc', NULL, NULL, 'evidence_confirmation', '432445fc-0b3b-48c8-b3bc-82dba4860046', 'Evidence Submitted: your prior learning', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Evidence Submitted</h3>\n  \n<p>Hi <strong>Franklin</strong>,</p>\n<p>Your evidence for <strong>your prior learning</strong> has been successfully submitted and is now pending review.</p>\n<p>You will receive another notification once your submission has been reviewed.</p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/6f5a552b-0124-4315-8f5a-21088ffffe08\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 17:26:07'),
('72c4698c-980a-40c4-84a0-da4d67308be4', 'manager@demo-sgs.com', NULL, NULL, NULL, 'evidence_confirmation', '54cc9368-85fc-4256-8cc8-986b84933825', 'Evidence Submitted: High Performance Microservices (SKILL-REDIS-196DAF)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-23 09:46:58'),
('75f90645-dcbd-4fa5-88f7-b72ef934df0a', 'admin@demo-sgs.com', NULL, NULL, NULL, 'admin_escalation', '9dd52aa8-371f-4102-b463-d3dec881994d:admin:9eed5694-5623-4a34-a4ce-b98234df8b8a', '[SGS Escalation] Escalation: Franklin overdue on sample', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 18:46:53'),
('76bdd743-1285-4d10-b42a-90c9e804cdbf', 'employee@demo-sgs.com', NULL, NULL, NULL, 'deadline_reminder', '7f018c3e-3706-4da1-b9d4-f298385f205e:3', '🟡 Reminder: SQL Essentials deadline in 3 day(s)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 18:46:53'),
('78061fdc-a8dc-4c78-ac01-8350a3b5d318', 'employee@demo-sgs.com', NULL, NULL, NULL, 'evidence_confirmation', '573eeebc-0404-42fd-bebd-3e6a42fd1109', 'Evidence Submitted: Python Basics', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 20:46:16'),
('79a6676a-24fe-4ec6-adff-36ae9ccca58f', 'employee@demo-sgs.com', NULL, NULL, NULL, 'evidence_confirmation', '4d182366-e9f9-4511-9e8c-1c79be012c8c', 'Evidence Submitted: Python Basics', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 16:10:27'),
('7b1101d1-9641-4746-a22b-ab0178c9fd83', 'franklin@kambaa.in', '7f15959e-cb66-4e75-9d47-9fab74b256fc', NULL, NULL, 'approval_completion', '432445fc-0b3b-48c8-b3bc-82dba4860046', 'Course Completed: your prior learning — 0 credits awarded', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">🎉 Course Completed</h3>\n  \n<p>Hi <strong>Franklin</strong>,</p>\n<p>Congratulations! Your evidence for <strong>your prior learning</strong> has been approved by <strong>Kavya</strong>.</p>\n<table style=\"border-collapse:collapse;width:100%;margin:16px 0;\">\n  <tr><td style=\"padding:8px;background:#f0fdf4;font-weight:bold;width:140px;\">Course</td>\n      <td style=\"padding:8px;background:#f0fdf4;\">your prior learning</td></tr>\n  <tr><td style=\"padding:8px;background:#f0fdf4;\">Credits Awarded</td>\n      <td style=\"padding:8px;background:#f0fdf4;color:#16a34a;font-weight:bold;\">+0</td></tr>\n</table>\n<p>Your credit balance has been updated. Keep up the great work!</p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/7b1101d1-9641-4746-a22b-ab0178c9fd83\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 17:26:29'),
('7ebd8781-50a0-41da-8e23-5c67edc1fb68', 'employee@demo-sgs.com', NULL, NULL, NULL, 'evidence_confirmation', '3e59d2d1-08bd-484c-9f1f-5cf5710d5d91', 'Evidence Submitted: your prior learning', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 21:05:17'),
('88b188cc-f973-46b9-96e4-57e0108c1d05', 'franklin@kambaa.in', '7f15959e-cb66-4e75-9d47-9fab74b256fc', NULL, NULL, 'evidence_confirmation', '9d247951-b9f8-4fd4-a7c0-0c7edd749025', 'Evidence Submitted: Zoho creator', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Evidence Submitted</h3>\n  \n<p>Hi <strong>Franklin</strong>,</p>\n<p>Your evidence for <strong>Zoho creator</strong> has been successfully submitted and is now pending review.</p>\n<p>You will receive another notification once your submission has been reviewed.</p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/88b188cc-f973-46b9-96e4-57e0108c1d05\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 18:35:56'),
('88eb0e40-a139-45a6-9db9-1a0fdbdc70b5', 'franklin@kambaa.in', '7f15959e-cb66-4e75-9d47-9fab74b256fc', NULL, NULL, 'approval_completion', 'ceca4c51-3cb3-4977-b5e8-f869134ef2bc', 'Course Completed: Freshworks Partners Certified Solution Engineer — 100 credits awarded', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">🎉 Course Completed</h3>\n  \n<p>Hi <strong>Franklin</strong>,</p>\n<p>Congratulations! Your evidence for <strong>Freshworks Partners Certified Solution Engineer</strong> has been approved by <strong>Kavya</strong>.</p>\n<table style=\"border-collapse:collapse;width:100%;margin:16px 0;\">\n  <tr><td style=\"padding:8px;background:#f0fdf4;font-weight:bold;width:140px;\">Course</td>\n      <td style=\"padding:8px;background:#f0fdf4;\">Freshworks Partners Certified Solution Engineer</td></tr>\n  <tr><td style=\"padding:8px;background:#f0fdf4;\">Credits Awarded</td>\n      <td style=\"padding:8px;background:#f0fdf4;color:#16a34a;font-weight:bold;\">+100</td></tr>\n</table>\n<p>Your credit balance has been updated. Keep up the great work!</p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/88eb0e40-a139-45a6-9db9-1a0fdbdc70b5\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 18:19:42'),
('95cc8f36-ef4f-4615-849d-7cdc8dea24f9', 'employee@demo-sgs.com', NULL, NULL, NULL, 'evidence_confirmation', '4a5018fd-6051-4282-bed6-3ffc7f02fcf0', 'Evidence Submitted: your prior learning', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 20:19:30'),
('9615e2d0-97d8-4ffb-a788-3e74436a48ab', 'manager@demo-sgs.com', NULL, NULL, NULL, 'approval_completion', '54cc9368-85fc-4256-8cc8-986b84933825', 'Course Completed: High Performance Microservices (SKILL-REDIS-196DAF) — 15 credits awarded', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-23 09:47:47'),
('a314c4ba-2e1b-40ec-9c32-84b89d2eb5e9', 'employee@demo-sgs.com', NULL, NULL, NULL, 'approval_completion', '3e59d2d1-08bd-484c-9f1f-5cf5710d5d91', 'Course Completed: your prior learning — 0 credits awarded', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 21:05:19'),
('a3928055-5412-42fd-b016-d4f157d6b31d', 'dhanush.rb@kambaa.in', NULL, NULL, NULL, 'evidence_confirmation', '9addccbe-982d-4d93-b8d1-7cc44a1df570', 'Evidence Submitted: High Performance Microservices (SKILL-REDIS-C14DB3)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 19:31:23'),
('b11ce735-2fd1-4dbd-9f71-eecb1998a240', 'manager@demo-sgs.com', NULL, NULL, NULL, 'manager_escalation', '4dcce8ae-05ac-437a-9ec7-1a517f0eef67:manager', 'Escalation: Employee User overdue on Python Basics', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 18:46:53'),
('b77aafe4-f13e-4f67-bffa-d2c45908dac3', 'employee@demo-sgs.com', NULL, NULL, NULL, 'evidence_confirmation', '89d58dbc-cd2d-46b2-b821-dd93e86320a5', 'Evidence Submitted: Python Basics', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 21:04:58'),
('bbb9e770-498c-4356-9ed8-e0218840f404', 'employee@demo-sgs.com', NULL, NULL, NULL, 'evidence_confirmation', '90b48b60-28ee-4dca-a409-08a6d71d2a03', 'Evidence Submitted: SQL Essentials', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 16:03:32'),
('c654c10c-fa82-4c39-8df1-d272ecbf78df', 'admin@demo-sgs.com', NULL, NULL, NULL, 'admin_escalation', '4dcce8ae-05ac-437a-9ec7-1a517f0eef67:admin:9eed5694-5623-4a34-a4ce-b98234df8b8a', '[SGS Escalation] Escalation: Employee User overdue on Python Basics', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 18:46:53'),
('cc5d55df-127a-4c39-a8b4-eee3fd33898b', 'dhanush.rb@kambaa.in', NULL, NULL, NULL, 'approval_completion', '1e6268e4-dc2b-48eb-ae2b-4e45a41e7680', 'Course Completed: High Performance Microservices (SKILL-REDIS-BF3300) — 15 credits awarded', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-23 09:29:01'),
('cd69abc3-52b4-4500-b6a4-fa33976181a4', 'franklin@kambaa.in', '7f15959e-cb66-4e75-9d47-9fab74b256fc', NULL, NULL, 'evidence_confirmation', 'ceca4c51-3cb3-4977-b5e8-f869134ef2bc', 'Evidence Submitted: Freshworks Partners Certified Solution Engineer', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Evidence Submitted</h3>\n  \n<p>Hi <strong>Franklin</strong>,</p>\n<p>Your evidence for <strong>Freshworks Partners Certified Solution Engineer</strong> has been successfully submitted and is now pending review.</p>\n<p>You will receive another notification once your submission has been reviewed.</p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/cd69abc3-52b4-4500-b6a4-fa33976181a4\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 18:19:30'),
('ceb00b54-b2c6-4ab1-9df3-b39dfbb90ce5', 'dhanush.rb@kambaa.in', '9633ec5d-c723-4088-afb4-0c194c0adb67', NULL, NULL, 'assignment_allocated', '0e324059-260a-4fde-9be4-3552b7b0a9e2', 'New Course Assignment: E2E Direct Course b2e4e0', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Course Assignment</h3>\n  \n<p>Hi <strong>Dhanush R B</strong>,</p>\n<p>You have been assigned a new course by <strong>Kavya</strong>.</p>\n<table style=\"border-collapse:collapse;width:100%;margin:16px 0;\">\n  <tr><td style=\"padding:8px;background:#eff6ff;font-weight:bold;width:140px;\">Course</td>\n      <td style=\"padding:8px;background:#eff6ff;\">E2E Direct Course b2e4e0</td></tr>\n  <tr><td style=\"padding:8px;\">Type</td><td style=\"padding:8px;\">optional</td></tr>\n  <tr><td style=\"padding:8px;background:#eff6ff;\">Deadline</td>\n      <td style=\"padding:8px;background:#eff6ff;color:#dc2626;font-weight:bold;\">2026-12-31</td></tr>\n</table>\n<p>Please log in to the SGS portal, complete the course, and upload your evidence before the deadline.</p>\n<p><a href=\"#\" style=\"background:#1d4ed8;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;display:inline-block;\">Open SGS Portal</a></p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/ceb00b54-b2c6-4ab1-9df3-b39dfbb90ce5\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 18:21:25'),
('cf338f21-97f4-4db4-9d7d-d49d53f79c68', 'dhanush.rb@kambaa.in', '9633ec5d-c723-4088-afb4-0c194c0adb67', NULL, NULL, 'evidence_confirmation', 'd2a4f603-5ac5-4633-a9f6-9c4a3adae880', 'Evidence Submitted: E2E Certified Course c2addc', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Evidence Submitted</h3>\n  \n<p>Hi <strong>Dhanush R B</strong>,</p>\n<p>Your evidence for <strong>E2E Certified Course c2addc</strong> has been successfully submitted and is now pending review.</p>\n<p>You will receive another notification once your submission has been reviewed.</p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/cf338f21-97f4-4db4-9d7d-d49d53f79c68\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 18:21:25'),
('d591bc50-cd05-4db2-924a-9daabcf36331', 'employee@demo-sgs.com', NULL, NULL, NULL, 'approval_completion', '4d182366-e9f9-4511-9e8c-1c79be012c8c', 'Course Completed: Python Basics — 5 credits awarded', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 16:10:29'),
('da114d4d-b73a-4ce9-a4ab-1453e1283e04', 'franklin@kambaa.in', NULL, NULL, NULL, 'overdue_notification', '9dd52aa8-371f-4102-b463-d3dec881994d', '⚠️ Overdue Assignment: sample', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-18 15:39:09'),
('da405e86-51ee-44f9-9026-c5492fcaae5b', 'dhanush.rb@kambaa.in', NULL, NULL, NULL, 'deadline_reminder', '60321275-d732-4262-a0e3-5ba365c00e60:1', '🔴 Urgent: Cloud Deployment Patterns (SKILL-REDIS-BF3300) deadline in 1 day(s)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-23 09:29:14'),
('dbbf15ce-e33c-47b5-b017-ced5be8a1739', 'employee@demo-sgs.com', NULL, NULL, NULL, 'evidence_confirmation', '760ae98d-a8d7-43db-a44a-09a37e76f9a4', 'Evidence Submitted: Python Basics', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 20:19:24'),
('e7038d13-f476-4b5f-8061-a8e18751fb2a', 'kavya@kambaa.in', '85870daa-273e-49bf-a92d-05dc484317d0', NULL, NULL, 'admin_escalation', '4dcce8ae-05ac-437a-9ec7-1a517f0eef67:admin:85870daa-273e-49bf-a92d-05dc484317d0', '[SGS Escalation] Escalation: Employee User overdue on Python Basics', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-19 18:46:53'),
('e70f356f-eef8-4adb-936d-9154348781e5', 'dhanush.rb@kambaa.in', '9633ec5d-c723-4088-afb4-0c194c0adb67', NULL, NULL, 'approval_completion', 'f9e7e3c7-cd78-477d-b080-729db83dbc4c', 'Course Completed: Freshworks Partners Certified Solution Engineer — 100 credits awarded', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">🎉 Course Completed</h3>\n  \n<p>Hi <strong>Dhanush R B</strong>,</p>\n<p>Congratulations! Your evidence for <strong>Freshworks Partners Certified Solution Engineer</strong> has been approved by <strong>Franklin</strong>.</p>\n<table style=\"border-collapse:collapse;width:100%;margin:16px 0;\">\n  <tr><td style=\"padding:8px;background:#f0fdf4;font-weight:bold;width:140px;\">Course</td>\n      <td style=\"padding:8px;background:#f0fdf4;\">Freshworks Partners Certified Solution Engineer</td></tr>\n  <tr><td style=\"padding:8px;background:#f0fdf4;\">Credits Awarded</td>\n      <td style=\"padding:8px;background:#f0fdf4;color:#16a34a;font-weight:bold;\">+100</td></tr>\n</table>\n<p>Your credit balance has been updated. Keep up the great work!</p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/e70f356f-eef8-4adb-936d-9154348781e5\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 16:57:31'),
('eee81d18-07e3-4e41-962d-c28a9c4d564e', 'employee@demo-sgs.com', NULL, NULL, NULL, 'deadline_reminder', '7f018c3e-3706-4da1-b9d4-f298385f205e:1', '🔴 Urgent: SQL Essentials deadline in 1 day(s)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 09:15:05'),
('f364fa95-b51b-48e3-be4e-6bf3d2ebf335', 'dhanush.rb@kambaa.in', '9633ec5d-c723-4088-afb4-0c194c0adb67', NULL, NULL, 'assignment_allocated', '3d7ed57b-3f85-4a8e-ab5d-cc8ec45d5e70', 'New Course Assignment: Freshworks Partners Certified Solution Engineer', '<!DOCTYPE html>\n<html><body style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;\">\n<div style=\"background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;\">\n  <h2 style=\"color:#fff;margin:0;\">SGS — Skill Governance System</h2>\n</div>\n<div style=\"background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;\">\n  <h3 style=\"color:#1d4ed8;margin-top:0;\">Course Assignment</h3>\n  \n<p>Hi <strong>Dhanush R B</strong>,</p>\n<p>You have been assigned a new course by <strong>Kavya</strong>.</p>\n<table style=\"border-collapse:collapse;width:100%;margin:16px 0;\">\n  <tr><td style=\"padding:8px;background:#eff6ff;font-weight:bold;width:140px;\">Course</td>\n      <td style=\"padding:8px;background:#eff6ff;\">Freshworks Partners Certified Solution Engineer</td></tr>\n  <tr><td style=\"padding:8px;\">Type</td><td style=\"padding:8px;\">mandatory</td></tr>\n  <tr><td style=\"padding:8px;background:#eff6ff;\">Deadline</td>\n      <td style=\"padding:8px;background:#eff6ff;color:#dc2626;font-weight:bold;\">2026-12-25</td></tr>\n</table>\n<p>Please log in to the SGS portal, complete the course, and upload your evidence before the deadline.</p>\n<p><a href=\"#\" style=\"background:#1d4ed8;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;display:inline-block;\">Open SGS Portal</a></p>\n  <hr style=\"border:none;border-top:1px solid #e2e8f0;margin:24px 0;\">\n  <p style=\"font-size:12px;color:#94a3b8;\">This is an automated message from the SGS platform. Please do not reply to this email.</p>\n</div>\n<img src=\"http://localhost:8000/api/email/track/open/f364fa95-b51b-48e3-be4e-6bf3d2ebf335\" width=\"1\" height=\"1\" alt=\"\" style=\"display:none;\" /></body></html>', 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-25 16:48:07'),
('f36deebe-328d-4a73-b6b0-9412f7bda1c7', 'dhanush.rb@kambaa.in', NULL, NULL, NULL, 'evidence_confirmation', '0ad78aeb-7d18-486b-ba6e-09cfd831ca20', 'Evidence Submitted: High Performance Microservices (SKILL-REDIS-CF514A)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-21 19:30:32'),
('fd93e68e-394b-4fb9-af74-30aec35bdf17', 'dhanush.rb@kambaa.in', NULL, NULL, NULL, 'overdue_notification', 'faf64af7-19e8-49d6-a9b9-e73dec4463eb', '⚠️ Overdue Assignment: Cloud Deployment Patterns (SKILL-REDIS-C14DB3)', NULL, 'queued', NULL, NULL, NULL, NULL, 0, '2026-11-23 09:08:35');

-- --------------------------------------------------------

--
-- Table structure for table `email_templates`
--

CREATE TABLE `email_templates` (
  `id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `subject` varchar(500) NOT NULL,
  `body_html` mediumtext NOT NULL,
  `category` varchar(100) NOT NULL DEFAULT 'general',
  `variables_json` text DEFAULT NULL,
  `created_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `email_templates`
--

INSERT INTO `email_templates` (`id`, `name`, `subject`, `body_html`, `category`, `variables_json`, `created_by`, `created_at`, `updated_at`) VALUES
('095ae16f-06e7-4b44-8807-1d6beb680e0f', 'Company Announcement / Newsletter', '{{announcement_title}}', '<!DOCTYPE html>\n<html>\n<body style=\"font-family: Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b;\">\n  <div style=\"max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;\">\n    <div style=\"background: #0f172a; padding: 20px 24px;\">\n      <h2 style=\"color: #ffffff; margin: 0; font-size: 20px;\">{{announcement_title}}</h2>\n    </div>\n    <div style=\"padding: 24px;\">\n      <p>Hello <strong>{{user_name}}</strong>,</p>\n      <div style=\"font-size: 15px; line-height: 1.7; color: #334155; margin: 20px 0;\">\n        {{content}}\n      </div>\n      <p style=\"margin-top: 30px; font-size: 14px; color: #64748b;\">\n        Best regards,<br>\n        <strong>{{sender_name}}</strong>\n      </p>\n    </div>\n  </div>\n</body>\n</html>', 'general', '[\"user_name\", \"announcement_title\", \"content\", \"sender_name\"]', NULL, '2026-11-23 17:53:46', '2026-11-23 17:53:46'),
('82800a49-e00e-4ed7-9c04-e4c3d63f4228', 'Welcome to SGS Platform', 'Welcome to Skill Governance System, {{user_name}}!', '<!DOCTYPE html>\n<html>\n<body style=\"font-family: Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b;\">\n  <div style=\"max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);\">\n    <div style=\"background: linear-gradient(135deg, #1e40af, #3b82f6); padding: 28px 24px; text-align: center;\">\n      <h1 style=\"color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;\">Welcome to SGS</h1>\n      <p style=\"color: #bfdbfe; margin: 6px 0 0 0; font-size: 14px;\">Skill Governance System</p>\n    </div>\n    <div style=\"padding: 28px 24px;\">\n      <p style=\"font-size: 16px; line-height: 1.6;\">Hello <strong>{{user_name}}</strong>,</p>\n      <p style=\"font-size: 14px; line-height: 1.6; color: #475569;\">\n        Your account on the Skill Governance System has been successfully set up. You can now access all learning pathways, track your credit targets, request company assets, and record course evidence.\n      </p>\n      <div style=\"background: #eff6ff; border-left: 4px solid #3b82f6; padding: 14px 18px; margin: 20px 0; border-radius: 4px;\">\n        <p style=\"margin: 0; font-size: 14px; color: #1e40af;\"><strong>Account Role:</strong> {{role}}</p>\n        <p style=\"margin: 6px 0 0 0; font-size: 14px; color: #1e40af;\"><strong>Email:</strong> {{user_email}}</p>\n      </div>\n      <div style=\"text-align: center; margin: 30px 0;\">\n        <a href=\"{{login_url}}\" style=\"background: #2563eb; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;\">Log In to Dashboard</a>\n      </div>\n      <p style=\"font-size: 12px; color: #94a3b8; text-align: center; margin-top: 30px; border-top: 1px solid #f1f5f9; padding-top: 16px;\">\n        If you have any questions, please contact your team administrator.\n      </p>\n    </div>\n  </div>\n</body>\n</html>', 'onboarding', '[\"user_name\", \"user_email\", \"role\", \"login_url\"]', NULL, '2026-11-23 17:53:46', '2026-11-23 17:53:46'),
('b99f0373-dd7f-44d1-af07-71d8858bea79', 'Course Evidence Approved', 'Evidence Approved: {{course_name}} (+{{credits}} credits)', '<!DOCTYPE html>\n<html>\n<body style=\"font-family: Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b;\">\n  <div style=\"max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;\">\n    <div style=\"background: #16a34a; padding: 20px 24px;\">\n      <h2 style=\"color: #ffffff; margin: 0; font-size: 20px;\">Congratulations! Evidence Approved</h2>\n    </div>\n    <div style=\"padding: 24px;\">\n      <p>Hello <strong>{{user_name}}</strong>,</p>\n      <p>Your evidence submission for <strong>{{course_name}}</strong> has been approved by <strong>{{reviewer_name}}</strong>.</p>\n      <div style=\"background: #f0fdf4; border: 1px solid #bbf7d0; padding: 18px; margin: 20px 0; border-radius: 6px; text-align: center;\">\n        <p style=\"margin: 0; font-size: 14px; color: #166534;\">Credits Awarded</p>\n        <h1 style=\"margin: 6px 0 0 0; color: #16a34a; font-size: 32px;\">+{{credits}}</h1>\n      </div>\n      <p style=\"font-size: 14px; color: #475569;\">These credits have been added towards your quarterly target and badge progress.</p>\n    </div>\n  </div>\n</body>\n</html>', 'achievement', '[\"user_name\", \"course_name\", \"credits\", \"reviewer_name\"]', NULL, '2026-11-23 17:53:46', '2026-11-23 17:53:46'),
('ba7039f1-733a-4f26-ae90-8d333d8cac53', 'sample', 'sample', 'smaple {{user_email}} ', 'general', NULL, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-23 18:12:42', '2026-11-23 18:12:42'),
('ba87abb7-35bf-4667-ab09-a334746dcec2', 'Upcoming Deadline Reminder', 'Reminder: {{course_name}} deadline approaching in {{days_left}} day(s)', '<!DOCTYPE html>\n<html>\n<body style=\"font-family: Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b;\">\n  <div style=\"max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;\">\n    <div style=\"background: #eab308; padding: 20px 24px;\">\n      <h2 style=\"color: #ffffff; margin: 0; font-size: 20px;\">Deadline Approaching</h2>\n    </div>\n    <div style=\"padding: 24px;\">\n      <p>Hello <strong>{{user_name}}</strong>,</p>\n      <p>This is a reminder that your assignment deadline for <strong>{{course_name}}</strong> is approaching.</p>\n      <div style=\"background: #fefce8; border-left: 4px solid #eab308; padding: 14px; margin: 16px 0;\">\n        <p style=\"margin: 0; font-size: 14px; color: #854d0e;\"><strong>Deadline:</strong> {{deadline}}</p>\n        <p style=\"margin: 6px 0 0 0; font-size: 14px; color: #854d0e;\"><strong>Time Remaining:</strong> {{days_left}} day(s)</p>\n      </div>\n      <p style=\"font-size: 14px; color: #475569;\">Please submit your evidence as soon as possible to avoid an overdue status.</p>\n    </div>\n  </div>\n</body>\n</html>', 'reminder', '[\"user_name\", \"course_name\", \"deadline\", \"days_left\"]', NULL, '2026-11-23 17:53:46', '2026-11-23 17:53:46'),
('bbbe2d1b-f458-4e2f-9b4c-be09d0adf13b', 'Course Assignment Alert', 'New Course Assigned: {{course_name}}', '<!DOCTYPE html>\n<html>\n<body style=\"font-family: Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b;\">\n  <div style=\"max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;\">\n    <div style=\"background: #1d4ed8; padding: 20px 24px;\">\n      <h2 style=\"color: #ffffff; margin: 0; font-size: 20px;\">New Course Assigned</h2>\n    </div>\n    <div style=\"padding: 24px;\">\n      <p>Hello <strong>{{user_name}}</strong>,</p>\n      <p>You have been assigned a new course by <strong>{{assigner_name}}</strong>.</p>\n      <table style=\"width: 100%; border-collapse: collapse; margin: 20px 0;\">\n        <tr style=\"border-bottom: 1px solid #e2e8f0;\">\n          <td style=\"padding: 10px; font-weight: bold; width: 140px; color: #64748b;\">Course</td>\n          <td style=\"padding: 10px; font-weight: 600; color: #0f172a;\">{{course_name}}</td>\n        </tr>\n        <tr style=\"border-bottom: 1px solid #e2e8f0;\">\n          <td style=\"padding: 10px; font-weight: bold; color: #64748b;\">Type</td>\n          <td style=\"padding: 10px; color: #0f172a;\">{{course_type}}</td>\n        </tr>\n        <tr>\n          <td style=\"padding: 10px; font-weight: bold; color: #64748b;\">Deadline</td>\n          <td style=\"padding: 10px; color: #dc2626; font-weight: bold;\">{{deadline}}</td>\n        </tr>\n      </table>\n      <p style=\"font-size: 14px; color: #475569;\">Please log in to review the course requirements and submit your evidence before the deadline.</p>\n    </div>\n  </div>\n</body>\n</html>', 'course', '[\"user_name\", \"course_name\", \"deadline\", \"course_type\", \"assigner_name\"]', NULL, '2026-11-23 17:53:46', '2026-11-23 17:53:46'),
('f1d1dcb8-6c61-4f1d-8f49-17718df4e83d', 'Badge Unlocked Celebration', 'Achievement Unlocked: You earned the {{badge_name}} badge!', '<!DOCTYPE html>\n<html>\n<body style=\"font-family: Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b;\">\n  <div style=\"max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;\">\n    <div style=\"background: linear-gradient(135deg, #7c3aed, #9333ea); padding: 24px; text-align: center;\">\n      <h2 style=\"color: #ffffff; margin: 0; font-size: 22px;\">New Badge Unlocked!</h2>\n    </div>\n    <div style=\"padding: 24px; text-align: center;\">\n      <p style=\"font-size: 16px;\">Congratulations <strong>{{user_name}}</strong>!</p>\n      <p style=\"font-size: 14px; color: #475569;\">You have reached a new milestone in your skill development journey.</p>\n      <div style=\"background: #faf5ff; border: 2px dashed #c084fc; padding: 20px; margin: 20px auto; border-radius: 8px; max-width: 300px;\">\n        <h3 style=\"margin: 0; color: #7e22ce; font-size: 20px;\">{{badge_name}}</h3>\n        <p style=\"margin: 6px 0 0 0; font-size: 13px; color: #6b21a8; font-weight: 600; text-transform: uppercase;\">{{badge_level}} Level</p>\n      </div>\n      <p style=\"font-size: 14px; color: #64748b;\">Total Credits Earned: <strong>{{total_credits}}</strong></p>\n    </div>\n  </div>\n</body>\n</html>', 'achievement', '[\"user_name\", \"badge_name\", \"badge_level\", \"total_credits\"]', NULL, '2026-11-23 17:53:46', '2026-11-23 17:53:46');

-- --------------------------------------------------------

--
-- Table structure for table `escalation_rules`
--

CREATE TABLE `escalation_rules` (
  `id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `trigger_event` varchar(100) NOT NULL,
  `days_threshold` int(11) NOT NULL DEFAULT 7,
  `escalate_to` enum('manager','admin','both') NOT NULL DEFAULT 'manager',
  `notification_template` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `evidence`
--

CREATE TABLE `evidence` (
  `id` char(36) NOT NULL,
  `assignment_id` char(36) DEFAULT NULL,
  `user_id` char(36) NOT NULL,
  `file_path` varchar(1000) NOT NULL,
  `file_name` varchar(500) NOT NULL,
  `file_size` int(11) DEFAULT NULL,
  `credential_url` varchar(1000) DEFAULT NULL,
  `issued_date` date DEFAULT NULL,
  `expiry_date` date DEFAULT NULL,
  `certificate_id` varchar(255) DEFAULT NULL,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `submitted_at` datetime NOT NULL DEFAULT current_timestamp(),
  `reviewed_by` char(36) DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `rejection_reason` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `evidence`
--

INSERT INTO `evidence` (`id`, `assignment_id`, `user_id`, `file_path`, `file_name`, `file_size`, `credential_url`, `issued_date`, `expiry_date`, `certificate_id`, `status`, `submitted_at`, `reviewed_by`, `reviewed_at`, `rejection_reason`) VALUES
('432445fc-0b3b-48c8-b3bc-82dba4860046', NULL, '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'f9451919-b745-496e-bd30-5a7f502893db.pdf', 'cert.pdf', 44, NULL, NULL, NULL, NULL, 'approved', '2026-11-25 17:26:07', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 11:56:29', NULL),
('54c35516-6204-4565-82ed-3fe1fa829027', '5ef72461-f801-4b8d-af6d-1c36b49b78ea', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '75b460ab-264d-4170-8021-db20e062a381.pdf', 'ok.pdf', 44, NULL, '2026-11-24', '2026-11-25', NULL, 'rejected', '2026-11-25 18:33:25', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 13:04:20', 'This is not valid certificate'),
('9d247951-b9f8-4fd4-a7c0-0c7edd749025', '5ef72461-f801-4b8d-af6d-1c36b49b78ea', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '605134ef-98a3-484b-84e4-eccf0ee371c2.pdf', 'cert.pdf', 44, NULL, NULL, NULL, NULL, 'approved', '2026-11-25 18:35:56', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 13:06:04', NULL),
('ceca4c51-3cb3-4977-b5e8-f869134ef2bc', 'dbe6adff-ee4a-4c20-9248-4e9809906234', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'f6709193-5218-4be1-a18f-4a87260358a7.pdf', 'cert.pdf', 44, NULL, '2026-11-24', '2026-11-25', NULL, 'approved', '2026-11-25 18:19:30', '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 12:49:42', NULL),
('f9e7e3c7-cd78-477d-b080-729db83dbc4c', '3d7ed57b-3f85-4a8e-ab5d-cc8ec45d5e70', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'f5588b09-1b37-4c98-991c-6486d256e742.pdf', 'Certificate of Achievement _ Learning.pdf', 244283, NULL, '2026-11-23', '2030-01-25', NULL, 'approved', '2026-11-25 16:51:38', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '2026-11-25 11:27:31', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `knowledge_comments`
--

CREATE TABLE `knowledge_comments` (
  `id` char(36) NOT NULL,
  `post_id` char(36) NOT NULL,
  `author_id` char(36) NOT NULL,
  `body` text NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `knowledge_posts`
--

CREATE TABLE `knowledge_posts` (
  `id` char(36) NOT NULL,
  `author_id` char(36) NOT NULL,
  `title` varchar(500) NOT NULL,
  `body` text NOT NULL,
  `course_id` char(36) DEFAULT NULL,
  `skill_tags` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL DEFAULT '[]' CHECK (json_valid(`skill_tags`)),
  `visibility` varchar(50) NOT NULL DEFAULT 'org',
  `status` varchar(50) NOT NULL DEFAULT 'submitted',
  `rejection_reason` text DEFAULT NULL,
  `override_reason` text DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `learning_pathways`
--

CREATE TABLE `learning_pathways` (
  `id` char(36) NOT NULL,
  `name` varchar(500) NOT NULL,
  `description` text DEFAULT NULL,
  `target_role` varchar(255) DEFAULT NULL,
  `target_department` varchar(255) DEFAULT NULL,
  `difficulty_level` enum('beginner','intermediate','advanced','expert') NOT NULL DEFAULT 'beginner',
  `estimated_duration_days` int(11) NOT NULL DEFAULT 30,
  `is_published` tinyint(1) NOT NULL DEFAULT 0,
  `created_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `learning_pathways`
--

INSERT INTO `learning_pathways` (`id`, `name`, `description`, `target_role`, `target_department`, `difficulty_level`, `estimated_duration_days`, `is_published`, `created_by`, `created_at`, `updated_at`) VALUES
('13c0fd86-cb27-4a8c-af03-422dcc83cc01', 'FreshworksCX pathways', 'FreshworksCX pathways', 'Tech team', 'Tech', 'beginner', 30, 1, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 16:46:52', '2026-11-25 17:28:15');

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `kind` varchar(100) NOT NULL,
  `title` varchar(500) NOT NULL,
  `body` text DEFAULT NULL,
  `link` varchar(500) DEFAULT NULL,
  `entity_id` varchar(255) DEFAULT NULL,
  `priority` enum('low','medium','high','critical') NOT NULL DEFAULT 'medium',
  `read_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`id`, `user_id`, `kind`, `title`, `body`, `link`, `entity_id`, `priority`, `read_at`, `created_at`) VALUES
('1449c947-3e3c-4fec-afa7-74dab7247625', '85870daa-273e-49bf-a92d-05dc484317d0', 'escalation_admin', 'Admin escalation: Franklin — \'sample\' 130d overdue', 'Franklin (franklin@kambaa.in) has an assignment overdue by 130 days. Manager: unassigned.', '/admin/users', '9dd52aa8-371f-4102-b463-d3dec881994d:admin:85870daa-273e-49bf-a92d-05dc484317d0', 'critical', '2026-11-20 13:26:55', '2026-11-18 16:25:18'),
('17040180-e6c5-408f-885e-f430a780bc35', '85870daa-273e-49bf-a92d-05dc484317d0', 'asset_request', 'New Asset Request: REQ-1001', 'New new asset request submitted for review (REQ-1001).', '/admin/assets', NULL, 'medium', '2026-11-23 11:53:29', '2026-11-23 17:03:48'),
('2c6ed9c1-daef-4e16-9bf4-0cb405763da0', '85870daa-273e-49bf-a92d-05dc484317d0', 'escalation_admin', 'Admin escalation: Employee User — \'Python Basics\' 9d overdue', 'Employee User (employee@demo-sgs.com) has an assignment overdue by 9 days. Manager: 633d704b-ebb5-4521-b2e7-2ce530308ed7.', '/admin/users', '4dcce8ae-05ac-437a-9ec7-1a517f0eef67:admin:85870daa-273e-49bf-a92d-05dc484317d0', 'critical', '2026-11-20 13:26:55', '2026-11-19 18:46:53'),
('3556e462-41eb-4518-a26f-24c21b1a5576', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'asset_assigned', 'Asset Assigned: Lenovo ThinkPad - Ultra 5 (AST-0001)', 'You have been assigned Lenovo ThinkPad - Ultra 5 [Tag: AST-0001, Serial: LNVO-THK-892301]. Please check your Asset Management dashboard.', '/employee/assets', NULL, 'medium', '2026-11-25 12:04:43', '2026-11-23 17:17:20'),
('3cbe3c35-d032-4fa8-a93f-234928ad6bec', '85870daa-273e-49bf-a92d-05dc484317d0', 'asset_request', 'New Asset Request: REQ-1001', 'New new asset request submitted for review (REQ-1001).', '/admin/assets', NULL, 'medium', '2026-11-23 11:53:29', '2026-11-23 17:05:27'),
('61fac86c-7227-4e6a-8a7d-e275c1930d99', '5ccd137d-c6b5-4138-bed2-fab2edbf2a91', 'asset_request', 'New Asset Request: REQ-1001', 'New new asset request submitted for review (REQ-1001).', '/admin/assets', NULL, 'medium', NULL, '2026-11-23 17:05:27'),
('8bd1b6ed-2447-41b0-88f0-fd45129d48b7', '5ccd137d-c6b5-4138-bed2-fab2edbf2a91', 'asset_request', 'New Asset Request: REQ-1001', 'New new asset request submitted for review (REQ-1001).', '/admin/assets', NULL, 'medium', NULL, '2026-11-23 17:03:48'),
('af760280-136c-4aec-9a8b-586768e8d641', 'b761dab5-2551-4550-8b96-bbb944b4200f', 'asset_assigned', 'Asset Assigned: Lenovo ThinkPad - Ultra 5 (AST-0001)', 'You have been assigned Lenovo ThinkPad - Ultra 5 [Tag: AST-0001, Serial: LNVO-THK-892301]. Please check your Asset Management dashboard.', '/employee/assets', NULL, 'medium', NULL, '2026-11-23 17:17:47'),
('c001c328-cf7a-4fb0-b0f6-bfc541bac6d4', 'b761dab5-2551-4550-8b96-bbb944b4200f', 'asset_allocated', 'Asset Request Approved: Dell Latitude 5440 - Core Ultra 7', 'Your request REQ-1001 has been approved! Dell Latitude 5440 - Core Ultra 7 (AST-0002) has been allocated to you. Please acknowledge receipt.', '/employee/assets', NULL, 'medium', NULL, '2026-11-23 17:18:04'),
('e7b69fa2-4163-47e1-b7cf-f8d57a73b50d', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'asset_assigned', 'Asset Assigned: Lenovo ThinkPad - Ultra 5 (AST-0001)', 'You have been assigned Lenovo ThinkPad - Ultra 5 [Tag: AST-0001, Serial: LNVO-THK-892301]. Please check your Asset Management dashboard.', '/employee/assets', NULL, 'medium', '2026-11-25 12:04:43', '2026-11-23 17:18:34');

-- --------------------------------------------------------

--
-- Table structure for table `pathway_courses`
--

CREATE TABLE `pathway_courses` (
  `id` char(36) NOT NULL,
  `pathway_id` char(36) NOT NULL,
  `course_id` char(36) NOT NULL,
  `sequence_order` int(11) NOT NULL DEFAULT 1,
  `is_optional` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `pathway_courses`
--

INSERT INTO `pathway_courses` (`id`, `pathway_id`, `course_id`, `sequence_order`, `is_optional`) VALUES
('7c98c4ca-6656-4a5a-9a11-96873f06596c', '13c0fd86-cb27-4a8c-af03-422dcc83cc01', 'a3078704-23ae-4d48-ac34-cb43b9a9c5c2', 2, 0),
('b1426433-3c81-40ac-938c-6f2aa51397bb', '13c0fd86-cb27-4a8c-af03-422dcc83cc01', 'e9fc2345-88fd-4170-b058-e7e80622a8bc', 1, 0);

-- --------------------------------------------------------

--
-- Table structure for table `profiles`
--

CREATE TABLE `profiles` (
  `id` char(36) NOT NULL,
  `email` varchar(255) NOT NULL,
  `full_name` varchar(255) NOT NULL DEFAULT '',
  `employee_code` varchar(100) DEFAULT NULL,
  `department` varchar(255) DEFAULT NULL,
  `team` varchar(255) DEFAULT NULL,
  `role_title` varchar(255) DEFAULT NULL,
  `reporting_manager_id` char(36) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `password_hash` varchar(255) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `mfa_secret` varchar(64) DEFAULT NULL,
  `mfa_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `collaborating_employee_id` char(36) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `profiles`
--

INSERT INTO `profiles` (`id`, `email`, `full_name`, `employee_code`, `department`, `team`, `role_title`, `reporting_manager_id`, `is_active`, `password_hash`, `created_at`, `updated_at`, `mfa_secret`, `mfa_enabled`, `collaborating_employee_id`) VALUES
('0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'sobika@kambaa.in', 'Sobika', 'INT001', 'Tech', 'Tech', 'Jr. AI Developer', 'cbdbd108-bdbf-4958-8062-841522cd5dd6', 1, '$2b$12$PHIg3wrawRJC8DMZJF/ZJevryrBVdIxndNNb37DEJq0Vx8BMUg0Z6', '2026-11-23 11:15:20', '2026-11-25 15:44:13', 'TSQHUYULEDNAXZ27LYOMWIFLDQ443USL', 0, '9633ec5d-c723-4088-afb4-0c194c0adb67'),
('5ccd137d-c6b5-4138-bed2-fab2edbf2a91', 'jagan@kambaa.in', 'jagan', NULL, NULL, NULL, 'ACEO', NULL, 1, '$2b$12$tg217QYY1Hi0lgO3.LpwXuwiCo4UU8GF2elK/pBm0gdNsfsS985rW', '2026-11-23 11:00:18', '2026-11-25 15:46:33', NULL, 0, NULL),
('7f15959e-cb66-4e75-9d47-9fab74b256fc', 'franklin@kambaa.in', 'Franklin', 'MGR01', 'Tech', 'Tech', 'Senior Tech Developer', '85870daa-273e-49bf-a92d-05dc484317d0', 1, '$2b$12$cWkkM9oVfsXQOskUqYJsDOp8vQVMPCiR2o7n4oOaGiyx9EnWRcHuG', '2026-11-23 11:02:01', '2026-11-24 18:44:16', NULL, 0, NULL),
('85870daa-273e-49bf-a92d-05dc484317d0', 'kavya@kambaa.in', 'Kavya', NULL, '', NULL, 'CEO', NULL, 1, '$2b$12$Iy0ZEtkVo.H85FfMXlaxPOf70RJ/GsgmO848qvPDDOsi4FxebKCbq', '2026-06-11 21:39:05', '2026-11-24 18:44:15', 'WFZCNA7TCXXCULPMZPRFPSLQX4XWRS5V', 0, NULL),
('9633ec5d-c723-4088-afb4-0c194c0adb67', 'dhanush.rb@kambaa.in', 'Dhanush R B', 'EMP01', 'AI', 'Tech', 'Jr. AI  Developer', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 1, '$2b$12$gMlKf59KcBw3m0BxLtrNbOg33GxITauKRJHityHFSTycz4piGsbKK', '2026-11-23 11:04:55', '2026-11-24 18:44:16', NULL, 0, NULL),
('b761dab5-2551-4550-8b96-bbb944b4200f', 'sibi@kambaa.in', 'Sibi', 'EMP02', 'AI', 'AI', 'Jr.AI Developer', '85870daa-273e-49bf-a92d-05dc484317d0', 1, '$2b$12$0OA6GwEOsi.9Kp8ZXQ6TZejTBK58ntx7qb2E5jnmeQAWuWhhP85tS', '2026-11-23 11:13:47', '2026-11-27 09:49:52', NULL, 0, NULL),
('cbdbd108-bdbf-4958-8062-841522cd5dd6', 'priyanka@kambaa.in', 'Priyanka', 'MGR02', 'Sales', 'Sales', 'Senior Sales developer', '5ccd137d-c6b5-4138-bed2-fab2edbf2a91', 1, '$2b$12$3Y7O/WRg.iJLCehALkx6vuuD2p.e.ufVS0doWV2j3Q.iiqR.t/B.K', '2026-11-23 11:10:13', '2026-11-23 11:12:06', NULL, 0, NULL),
('d81cc7ad-8cd9-43ce-8760-667f19aea955', 'dhinakaran@kambaa.in', 'Dhinakaran', 'MGR03', 'DM', 'DM', 'Senior DM', '85870daa-273e-49bf-a92d-05dc484317d0', 1, '$2b$12$vB0FvIAgSmPHfLv3mHjkqOqi.LifKJ9EQ6xOQ.d7.8muFyGHlh2AW', '2026-11-23 11:11:28', '2026-11-23 11:11:28', NULL, 0, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `refresh_tokens`
--

CREATE TABLE `refresh_tokens` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `jti` varchar(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `revoked` tinyint(1) NOT NULL DEFAULT 0,
  `replaced_by_jti` varchar(64) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `refresh_tokens`
--

INSERT INTO `refresh_tokens` (`id`, `user_id`, `jti`, `expires_at`, `revoked`, `replaced_by_jti`, `created_at`) VALUES
('008fadb5-a868-474f-a52d-e553bc8efd6a', '85870daa-273e-49bf-a92d-05dc484317d0', '36aa3ff7-bc36-46fe-a7fb-f4ac86fbcbc5', '2026-12-25 05:42:35', 1, '61996e0e-41d7-442d-bf8c-430806ed5226', '2026-11-25 11:12:35'),
('042eab04-8d4c-4e0d-b805-b10f6f8f1f78', '85870daa-273e-49bf-a92d-05dc484317d0', '4de90b35-810a-4d99-bcf3-a1b2d8cc87f1', '2026-12-25 10:04:17', 0, NULL, '2026-11-25 15:34:17'),
('049dcdca-3608-4859-ae8f-ca5347d765fe', '85870daa-273e-49bf-a92d-05dc484317d0', 'b7c3481b-00e0-43fa-bbef-dbadf61aa437', '2026-12-21 13:17:15', 0, NULL, '2026-11-21 18:47:15'),
('0796bb54-7d68-4110-a1a9-b7f15738b8c3', '9633ec5d-c723-4088-afb4-0c194c0adb67', '44adea60-8c0b-43cb-b86c-dd54a3e0db8e', '2026-12-25 10:14:16', 1, '782ffa58-b238-443c-ab6f-168e88e91809', '2026-11-25 15:44:16'),
('094d694f-64d1-49fb-aa85-297d21c66f5f', '85870daa-273e-49bf-a92d-05dc484317d0', '5f7726e7-32ca-4148-a5ae-a88bf734c85e', '2026-12-23 07:29:27', 0, NULL, '2026-11-23 12:59:27'),
('09b90cd2-6c40-4f5c-a1b3-b366d39c1d75', '85870daa-273e-49bf-a92d-05dc484317d0', 'b4bf8e53-f84a-4ea4-bedd-d17ee29ef658', '2026-12-23 11:02:50', 1, '8066de3a-f4fe-459c-bf30-9c3c3c41ac0f', '2026-11-23 16:32:50'),
('0b1953d2-f5d0-46a1-a81b-5caac416e3ab', '85870daa-273e-49bf-a92d-05dc484317d0', 'faed647b-d2b4-4fa2-b798-ccb36666217c', '2026-12-27 04:15:24', 0, NULL, '2026-11-27 09:45:24'),
('118cf50b-0e64-4b3c-87c5-c6e25f25a047', '85870daa-273e-49bf-a92d-05dc484317d0', '7498d541-50c1-4b50-a2b2-dc9f69a33038', '2026-12-25 12:37:47', 1, '59af5c8d-a877-4e1a-8e12-90f4abfa33aa', '2026-11-25 18:07:47'),
('125b53ad-53d0-4ecd-a0b7-0ba682e57769', '85870daa-273e-49bf-a92d-05dc484317d0', 'b3f4bb5b-c763-438a-acbc-6aa108460f86', '2026-12-23 12:32:57', 0, NULL, '2026-11-23 18:02:57'),
('1549d142-1b92-4b9d-8951-275f5a93c9dd', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '1b7a3464-3961-455b-95b9-94a91d3c172f', '2026-12-25 10:04:18', 0, NULL, '2026-11-25 15:34:18'),
('16b6d89a-5960-4cc4-b490-f2e3978f6709', '85870daa-273e-49bf-a92d-05dc484317d0', 'ff7b2f1c-60b8-402e-aee8-63d0aeff81c8', '2026-12-25 10:04:53', 0, NULL, '2026-11-25 15:34:53'),
('1743f784-1535-4582-8151-494a3027ec36', '85870daa-273e-49bf-a92d-05dc484317d0', '051ee702-5e49-4324-9490-02a3edbec3fe', '2026-12-26 04:35:29', 0, NULL, '2026-11-26 10:05:29'),
('19989491-e357-4dc9-bfbd-42632a249412', '85870daa-273e-49bf-a92d-05dc484317d0', '1c47e213-bc8e-4b20-958b-09c86b28d0df', '2026-12-23 07:04:29', 1, 'eb44ca60-94f1-4613-80bf-6d939343330c', '2026-11-23 12:34:30'),
('1afe2af9-4bee-4da8-9f89-34933b3a0ea5', '85870daa-273e-49bf-a92d-05dc484317d0', 'a7180910-9cbc-4cc4-a5a7-06222f51beeb', '2026-12-23 07:17:03', 0, NULL, '2026-11-23 12:47:03'),
('1d0b9ca2-96eb-47fd-b79b-6aaa2bdf7989', '85870daa-273e-49bf-a92d-05dc484317d0', '59af5c8d-a877-4e1a-8e12-90f4abfa33aa', '2026-12-25 14:57:42', 1, '051ee702-5e49-4324-9490-02a3edbec3fe', '2026-11-25 20:27:42'),
('1ffbdf61-6716-47bf-b6e3-5a35bd0c79b5', '85870daa-273e-49bf-a92d-05dc484317d0', '0ee7a37d-5360-4e39-82a8-b078f5e7bc53', '2026-12-23 12:32:10', 0, NULL, '2026-11-23 18:02:10'),
('243cb04e-3cb8-4cb5-a1ce-98aba4b4984c', '85870daa-273e-49bf-a92d-05dc484317d0', 'ef1d5b80-7a4f-4099-9e60-19d74dcb01a1', '2026-12-25 11:36:49', 0, NULL, '2026-11-25 17:06:49'),
('2722f49b-0691-42c0-b050-dac338d08adc', '85870daa-273e-49bf-a92d-05dc484317d0', '9e131ac3-7205-44da-9dda-d2ed0d343386', '2026-12-23 12:35:08', 0, NULL, '2026-11-23 18:05:08'),
('276401e1-0b2b-4be7-a067-1cfc37a6f71f', '85870daa-273e-49bf-a92d-05dc484317d0', '61996e0e-41d7-442d-bf8c-430806ed5226', '2026-12-25 06:44:21', 1, '14cd5543-7968-4baa-ba82-45b6c86da362', '2026-11-25 12:14:21'),
('29f324c6-98ff-4691-9a96-9afbbba10b32', '9633ec5d-c723-4088-afb4-0c194c0adb67', '467131ed-f66e-4f93-8a28-5d2410ada461', '2026-12-24 13:15:43', 0, NULL, '2026-11-24 18:45:43'),
('2a9af9b9-3183-46cc-8a93-49e70545c83c', '9633ec5d-c723-4088-afb4-0c194c0adb67', '3632d6fe-c1b6-483f-897c-484b941c9d2e', '2026-12-25 14:03:51', 0, NULL, '2026-11-25 19:33:51'),
('30388a2b-92d3-4618-acbb-6c4567d50578', '85870daa-273e-49bf-a92d-05dc484317d0', '000bc346-1327-4d16-b819-b6e25e379a53', '2026-12-23 09:00:01', 1, '309d3fc7-137b-433f-a64e-71b77b5264bc', '2026-11-23 14:30:01'),
('323e79cd-bda5-4937-98d3-c503eaf9ccda', '85870daa-273e-49bf-a92d-05dc484317d0', 'cac30f7e-46f6-4f2f-a72c-ecb7ebe210a2', '2026-12-25 07:58:51', 0, NULL, '2026-11-25 13:28:51'),
('3330b295-ab03-40a4-9d0a-668e9e455007', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '805bcba3-7252-4e80-acab-a8ec65b442f8', '2026-12-25 06:20:54', 1, 'd383224e-a559-435d-846a-3c039d76cdad', '2026-11-25 11:50:54'),
('337fb11a-3ff7-4f0a-a6c4-b9e9fff2dab7', '85870daa-273e-49bf-a92d-05dc484317d0', '309d3fc7-137b-433f-a64e-71b77b5264bc', '2026-12-23 10:00:57', 0, NULL, '2026-11-23 15:30:57'),
('33e173d7-029f-4342-9472-e5b169018e23', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'd383224e-a559-435d-846a-3c039d76cdad', '2026-12-25 07:21:26', 1, '237bddee-6693-4dcd-9c08-b723174d208c', '2026-11-25 12:51:26'),
('3553a1f0-82db-4d8e-b2b9-b82716aa3804', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'd32eb483-1642-44ed-8f1a-4347727f34cc', '2026-12-25 12:51:24', 0, NULL, '2026-11-25 18:21:24'),
('39c1ad12-61ac-45c9-981a-f11d4bad2c9c', '85870daa-273e-49bf-a92d-05dc484317d0', '039ef384-333c-4297-bc53-d663891dd77e', '2026-12-23 09:59:55', 0, NULL, '2026-11-23 15:29:55'),
('3a2f63c9-0c7e-479b-9a54-523547c5fe66', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', '5e51230b-9937-414c-9ff9-21f211a8c558', '2026-12-25 14:57:44', 1, 'faf87823-b071-4640-9098-2e3f8da2b42c', '2026-11-25 20:27:45'),
('3a3bac12-1060-4daa-b891-6dff5c872e3d', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', '6a4ecaee-1302-4501-8615-d4c7a40a989a', '2026-12-25 09:44:18', 1, 'fc68ba6b-3dfd-4429-9525-7548d4538640', '2026-11-25 15:14:18'),
('3a49103a-4283-4f26-8c29-fab8617fcf33', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '51dfebee-de04-45a9-8273-3d26c5cd32a7', '2026-12-25 11:41:51', 0, NULL, '2026-11-25 17:11:51'),
('3b0ae16f-4795-4bf2-b3d3-3028d0e0ffff', '9633ec5d-c723-4088-afb4-0c194c0adb67', '36ad71e3-eee8-421b-b2eb-169995e09e6b', '2026-12-25 07:58:52', 0, NULL, '2026-11-25 13:28:52'),
('3c174527-1b36-499a-bdae-e327d09245b3', '85870daa-273e-49bf-a92d-05dc484317d0', '8e35464c-adba-4a60-a682-a0328bd95267', '2026-12-23 09:10:29', 0, NULL, '2026-11-23 14:40:29'),
('3d76207b-96f6-47b8-a9d3-f09ce6292912', '85870daa-273e-49bf-a92d-05dc484317d0', '6a82edd8-139c-48d1-81b2-0e5fec5184d6', '2026-12-23 12:50:42', 0, NULL, '2026-11-23 18:20:42'),
('3f12677f-953f-4bf5-a758-fa4344d05fe0', '9633ec5d-c723-4088-afb4-0c194c0adb67', '90cf2433-0b79-4831-b36a-399ae5b07904', '2026-12-25 10:13:44', 0, NULL, '2026-11-25 15:43:44'),
('41c3699c-dc44-4079-a717-222fe06b361c', '85870daa-273e-49bf-a92d-05dc484317d0', 'e0dbce09-03bd-4439-883b-b302e52082ef', '2026-12-25 10:13:42', 0, NULL, '2026-11-25 15:43:42'),
('444c97eb-86dd-4bae-810d-b38882753306', '85870daa-273e-49bf-a92d-05dc484317d0', '6de95e43-9943-44db-a420-9e88f1f4c9b0', '2026-12-23 11:34:51', 0, NULL, '2026-11-23 17:04:51'),
('44d4745a-5df3-4251-b2bb-f7448d83471b', '85870daa-273e-49bf-a92d-05dc484317d0', '0187c4d9-7fd9-41c3-9cbe-003658db5982', '2026-12-24 13:14:31', 0, NULL, '2026-11-24 18:44:31'),
('45984ab0-7dd0-47a9-85c7-1a3e035bb1f7', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'fc68ba6b-3dfd-4429-9525-7548d4538640', '2026-12-25 12:48:11', 1, '5e51230b-9937-414c-9ff9-21f211a8c558', '2026-11-25 18:18:11'),
('46407f73-9f9e-4c61-aafa-c0edbf2016b7', '85870daa-273e-49bf-a92d-05dc484317d0', 'dcbb954d-3637-44ef-98f0-2825e1204e09', '2026-12-23 05:31:08', 0, NULL, '2026-11-23 11:01:08'),
('48ff54ee-da54-44c7-837d-3f9f3dd8641a', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'c816d51b-fafd-4345-bd97-f198030b0664', '2026-12-25 10:05:37', 0, NULL, '2026-11-25 15:35:37'),
('499a8d14-9249-4519-821a-b3544748983f', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', '20d6b0bf-e93a-4655-8200-68692969e2cc', '2026-12-25 10:40:27', 0, NULL, '2026-11-25 16:10:27'),
('4c94fec8-9500-457d-aad4-87a64d7955f6', '85870daa-273e-49bf-a92d-05dc484317d0', 'eb44ca60-94f1-4613-80bf-6d939343330c', '2026-12-23 08:59:30', 0, NULL, '2026-11-23 14:29:31'),
('4e98a087-8ca8-4ae7-a17b-74b9d34d6a68', '85870daa-273e-49bf-a92d-05dc484317d0', '3ec4a639-e2c0-4f6c-a9a5-b1bd57ca7f9c', '2026-12-23 12:35:36', 0, NULL, '2026-11-23 18:05:36'),
('53fcca30-9fbe-4d41-9954-0ed6dc0a5edc', '85870daa-273e-49bf-a92d-05dc484317d0', 'ed0cb86e-bbef-4ef3-a992-a50c36dc8d9b', '2026-12-25 07:58:18', 0, NULL, '2026-11-25 13:28:18'),
('543ceec6-25fb-45e5-ab26-ed91c55fc8a8', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'b58d0077-dffd-4daa-bd5d-67d12b9336fe', '2026-12-25 06:23:11', 1, '10ada06d-eb58-41e9-977d-c7ad1e193d23', '2026-11-25 11:53:11'),
('5ab145f5-3fc8-42f8-8fb1-33d7145d27a0', '85870daa-273e-49bf-a92d-05dc484317d0', 'ebbb40c7-2855-4cd8-8818-40e9bc21149c', '2026-12-25 06:55:28', 0, NULL, '2026-11-25 12:25:28'),
('5b15147a-0c18-45f9-995c-fa6b4ff9e017', '9633ec5d-c723-4088-afb4-0c194c0adb67', '28be98c7-22d8-4206-a560-f25cec19f629', '2026-12-25 07:58:39', 0, NULL, '2026-11-25 13:28:39'),
('5c12e6c7-82fc-4eab-a474-08f9add5ca55', '85870daa-273e-49bf-a92d-05dc484317d0', '4adf3ca9-4134-4f67-82fb-5dc5c2176b0e', '2026-12-25 10:03:30', 0, NULL, '2026-11-25 15:33:30'),
('5f1a5f69-8b12-4f4a-a5d0-6f95a831c9ed', '85870daa-273e-49bf-a92d-05dc484317d0', 'bae87d93-aacd-4edd-92a8-4c64130d6f15', '2026-12-25 10:44:53', 1, '26ecb053-a9a6-4a40-b941-83c87121babc', '2026-11-25 16:14:53'),
('61e9992b-1ce2-4463-90bb-46a3cc50fd2f', '85870daa-273e-49bf-a92d-05dc484317d0', 'b6df0cd7-5b5e-4d06-b3bd-a2b9ca9827cd', '2026-12-24 04:57:36', 0, NULL, '2026-11-24 10:27:36'),
('623959fd-51da-4d99-b2d9-12eb4a990048', '85870daa-273e-49bf-a92d-05dc484317d0', 'ea7122c7-43b2-42b3-99a5-62c761b307c3', '2026-12-25 12:51:24', 0, NULL, '2026-11-25 18:21:24'),
('63774d35-ed46-4913-9344-df71727c3365', '9633ec5d-c723-4088-afb4-0c194c0adb67', '85dcbe45-dba8-4c81-b97e-e4f6c3b1e92a', '2026-12-25 10:05:37', 0, NULL, '2026-11-25 15:35:37'),
('64d4f53f-f2ea-47be-b730-fdf29e1d1761', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'd5ac60e6-c7b9-487c-ad10-7bfce6dcf7e5', '2026-12-25 08:22:07', 0, NULL, '2026-11-25 13:52:07'),
('658dfec2-b229-4552-9548-b4b0590ca7b8', '9633ec5d-c723-4088-afb4-0c194c0adb67', '10ada06d-eb58-41e9-977d-c7ad1e193d23', '2026-12-25 07:28:00', 1, '44adea60-8c0b-43cb-b86c-dd54a3e0db8e', '2026-11-25 12:58:00'),
('65c15f33-428f-4fc9-af76-02b80f8bc4fe', '85870daa-273e-49bf-a92d-05dc484317d0', '9eee4261-41cb-4c90-9859-0eac62e805d5', '2026-12-23 10:12:42', 0, NULL, '2026-11-23 15:42:42'),
('6bc80f10-5799-4279-8c67-9242335cfbda', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'e54d2dba-2de4-4535-9cfe-0ed51c3c6970', '2026-12-26 04:09:54', 0, NULL, '2026-11-26 09:39:54'),
('6c62c26d-d15f-4cc8-a578-211be36dcfc5', '85870daa-273e-49bf-a92d-05dc484317d0', '0a6f72af-6794-420f-a9f1-e7c1b2800c84', '2026-12-23 09:58:19', 0, NULL, '2026-11-23 15:28:19'),
('6d9b018c-ce9e-4006-adfd-af00fa35aa1b', '85870daa-273e-49bf-a92d-05dc484317d0', 'ab2355cd-7952-4ab8-871c-a15fee876d11', '2026-12-25 06:19:18', 1, NULL, '2026-11-25 11:49:18'),
('716d354a-b5a7-4763-8372-0138a5f699df', '85870daa-273e-49bf-a92d-05dc484317d0', '29e924f9-d8fd-42f0-b492-0d0f7b1a0e2c', '2026-12-25 08:21:55', 0, NULL, '2026-11-25 13:51:55'),
('72dfafb1-e470-4529-9f40-cd3fe988fb10', '9633ec5d-c723-4088-afb4-0c194c0adb67', '293f523d-b65b-4ade-a01c-19f7e5fd211f', '2026-12-25 10:40:26', 0, NULL, '2026-11-25 16:10:26'),
('741fee3e-bca4-42ba-b9c6-dd41519db728', '85870daa-273e-49bf-a92d-05dc484317d0', '51f1ca60-4c33-44d4-8a23-e96136767512', '2026-12-25 12:06:18', 0, NULL, '2026-11-25 17:36:18'),
('76e012f2-8cea-4fe5-a8a9-73c023c68085', '85870daa-273e-49bf-a92d-05dc484317d0', '8066de3a-f4fe-459c-bf30-9c3c3c41ac0f', '2026-12-23 12:02:52', 0, NULL, '2026-11-23 17:32:52'),
('76ea521c-8ef8-43e5-9737-2abd010856a5', '85870daa-273e-49bf-a92d-05dc484317d0', 'f0e70f37-1481-4a43-bb68-e6feddfcc902', '2026-12-20 13:43:15', 0, NULL, '2026-11-20 19:13:15'),
('775a99d1-ddfd-4721-a428-2d0eeaa184ef', '9633ec5d-c723-4088-afb4-0c194c0adb67', '8395424c-2e40-4e37-b502-4681c1bf8ffc', '2026-12-25 08:22:06', 0, NULL, '2026-11-25 13:52:06'),
('795e2f02-e9eb-4b0b-a0e9-d2c75dd433b5', '85870daa-273e-49bf-a92d-05dc484317d0', '5d6fba5b-c648-4b0d-96f6-23c4ce836347', '2026-12-25 07:58:01', 0, NULL, '2026-11-25 13:28:01'),
('7aa05682-403c-476a-bbab-d88189a35d94', '85870daa-273e-49bf-a92d-05dc484317d0', '1babfe0f-197e-488d-a803-17f2c5b0af46', '2026-12-25 06:55:06', 0, NULL, '2026-11-25 12:25:06'),
('7b915166-c7c0-466b-b885-32492cdb0c0b', '85870daa-273e-49bf-a92d-05dc484317d0', '3005b6da-6d71-4dbc-903d-0f6378491d26', '2026-12-23 13:02:59', 1, 'b6df0cd7-5b5e-4d06-b3bd-a2b9ca9827cd', '2026-11-23 18:32:59'),
('7e2002f1-4b69-43d7-887b-9b5a4311c3cd', '85870daa-273e-49bf-a92d-05dc484317d0', '13a89158-2683-4303-b0fb-8331c9848deb', '2026-12-25 12:06:01', 0, NULL, '2026-11-25 17:36:01'),
('7e400819-d4ee-4477-9c21-0b936c65bdae', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '170536f6-f003-41ba-b979-d1a42bbe2797', '2026-12-25 10:13:43', 0, NULL, '2026-11-25 15:43:43'),
('7e8b4bb5-e63e-482a-b7ef-19e21fba5c70', '85870daa-273e-49bf-a92d-05dc484317d0', '571b8ddc-2ed0-4185-8384-b46e6f882568', '2026-12-25 11:37:01', 0, NULL, '2026-11-25 17:07:01'),
('805df286-6f8e-4abb-8c11-9375c368a118', '85870daa-273e-49bf-a92d-05dc484317d0', '455fec20-5424-4b5e-a2c3-2fca896ebb0d', '2026-12-25 10:03:00', 0, NULL, '2026-11-25 15:33:00'),
('83a01833-3b5b-47b0-9522-87eb68fe3eaf', '85870daa-273e-49bf-a92d-05dc484317d0', 'd518fefd-9d8f-4ff4-bb3a-e9d70a1d56f6', '2026-12-26 05:36:58', 0, NULL, '2026-11-26 11:06:58'),
('873029d8-a504-478f-9675-18ebd2aaa874', '85870daa-273e-49bf-a92d-05dc484317d0', '8f2bac97-9985-4610-b629-9396e89e6f05', '2026-12-24 13:15:43', 0, NULL, '2026-11-24 18:45:43'),
('88a694b4-321c-4119-bc1c-768e04786d7f', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '01ec59c3-8be1-4410-99b7-14f23895f8a1', '2026-12-25 13:17:37', 1, 'e54d2dba-2de4-4535-9cfe-0ed51c3c6970', '2026-11-25 18:47:37'),
('8dc3e671-173a-40d7-bea9-db9b9d30f037', '85870daa-273e-49bf-a92d-05dc484317d0', 'adade248-ca6e-4929-943d-293cc0b0309f', '2026-12-25 10:05:11', 0, NULL, '2026-11-25 15:35:11'),
('8f935bb2-b7e8-485a-92fe-7a38999dfbae', '85870daa-273e-49bf-a92d-05dc484317d0', 'e8203c2c-2f5c-4ccf-9b6d-c92853111b9b', '2026-12-23 03:49:32', 1, '9f2d0a5a-f588-4482-88c6-e2ae421b9651', '2026-11-23 09:19:32'),
('984ecc1b-7a05-47d5-b491-f7647e2f9574', '85870daa-273e-49bf-a92d-05dc484317d0', '1a8e27ab-949b-40bf-91da-67f861b6ae9c', '2026-12-20 12:40:38', 1, 'f0e70f37-1481-4a43-bb68-e6feddfcc902', '2026-11-20 18:10:38'),
('9b2a6c4e-8f8b-4622-9f1e-07ba5c874fc2', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'ae4b68e8-aff8-4589-bc89-5ebfb4c7a80a', '2026-12-25 07:58:25', 0, NULL, '2026-11-25 13:28:25'),
('9d453b33-2026-4a8f-b872-ad65a3d19341', '85870daa-273e-49bf-a92d-05dc484317d0', 'c89189ac-7dfa-4cd1-a7ba-d7b55650d6c0', '2026-12-23 05:28:10', 1, 'd0c1df9b-b023-4e76-9bdc-5ea9451b92af', '2026-11-23 10:58:10'),
('9dbbc498-15e8-4a9a-9b84-c9c5caf39fb2', '9633ec5d-c723-4088-afb4-0c194c0adb67', '53d99233-cd0e-4a05-a0c4-595d71d72282', '2026-12-25 10:39:36', 0, NULL, '2026-11-25 16:09:36'),
('9e07b100-058d-42c0-8146-4cd022001440', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'ba84e951-0407-4e7c-b9d7-39c86c53fe10', '2026-12-25 10:39:37', 0, NULL, '2026-11-25 16:09:37'),
('9fc74858-d1a9-4efe-b2f0-eafbfebd53dd', '85870daa-273e-49bf-a92d-05dc484317d0', '79e7059c-dc94-4f82-b70c-dfc145c58ad9', '2026-12-23 11:40:39', 0, NULL, '2026-11-23 17:10:39'),
('a191722e-0b0f-492a-b726-652e5c360ee7', '85870daa-273e-49bf-a92d-05dc484317d0', '1943d215-38ee-483a-b242-289722127d31', '2026-12-21 12:04:22', 1, 'b7c3481b-00e0-43fa-bbef-dbadf61aa437', '2026-11-21 17:34:22'),
('a2599457-b792-4c98-afa5-00e772e37cc8', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'e131abce-5152-4fe1-b3b3-089e1e78cd39', '2026-12-25 10:04:18', 0, NULL, '2026-11-25 15:34:18'),
('a2d6ca96-7344-41af-afdf-87dd0bdd4ede', '85870daa-273e-49bf-a92d-05dc484317d0', 'd0c1df9b-b023-4e76-9bdc-5ea9451b92af', '2026-12-23 06:54:22', 1, '8e35464c-adba-4a60-a682-a0328bd95267', '2026-11-23 12:24:22'),
('a817fde6-a4a8-4e7f-aca2-8555b82b8709', '85870daa-273e-49bf-a92d-05dc484317d0', '4883df46-40e9-4ff3-b031-b879f0a5193b', '2026-12-25 07:42:47', 0, NULL, '2026-11-25 13:12:47'),
('adf2badc-2723-4e0f-91b4-cac4928df1aa', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', '570d01fc-4e5d-4bf7-bd9c-5a81efcdd84c', '2026-12-24 13:15:44', 0, NULL, '2026-11-24 18:45:44'),
('b5873bdf-fee7-44c3-854d-b44e891c94fe', '9633ec5d-c723-4088-afb4-0c194c0adb67', '782ffa58-b238-443c-ab6f-168e88e91809', '2026-12-25 11:18:51', 1, '963e3eb1-02b1-4db1-ad0f-7cf56d1c018d', '2026-11-25 16:48:51'),
('b991c69c-b94e-4974-aec4-a2d7987940df', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', '74fa1c50-2168-4c75-b0f3-ced85460ae2e', '2026-12-25 06:25:38', 1, '6a4ecaee-1302-4501-8615-d4c7a40a989a', '2026-11-25 11:55:38'),
('bb002761-0940-4187-b824-2f0ec5cb93a0', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'ebee568a-e369-4959-ac47-a2f7dd9b6861', '2026-12-25 12:17:35', 1, '01ec59c3-8be1-4410-99b7-14f23895f8a1', '2026-11-25 17:47:35'),
('bb604e6e-540b-4895-bd59-9888858b7f1f', '85870daa-273e-49bf-a92d-05dc484317d0', '9f2d0a5a-f588-4482-88c6-e2ae421b9651', '2026-12-23 04:49:37', 1, '1c47e213-bc8e-4b20-958b-09c86b28d0df', '2026-11-23 10:19:38'),
('c4fd4de2-287e-4b93-a455-e27abd004482', '85870daa-273e-49bf-a92d-05dc484317d0', 'e9fe94bc-c4a0-4947-b092-588b2c4c6e3e', '2026-12-23 07:29:46', 0, NULL, '2026-11-23 12:59:46'),
('c792ba2c-b31a-4efc-af7f-0385d87c269e', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'c51beaad-2956-433c-b86b-23eaf78d7d19', '2026-12-25 10:36:07', 0, NULL, '2026-11-25 16:06:07'),
('ca7048e5-ab8f-4f65-b1c6-48ab6eb23915', '85870daa-273e-49bf-a92d-05dc484317d0', '26ecb053-a9a6-4a40-b941-83c87121babc', '2026-12-25 11:56:13', 0, NULL, '2026-11-25 17:26:13'),
('cbb1523c-a3bf-46ec-984d-c09b67fcf636', '85870daa-273e-49bf-a92d-05dc484317d0', '2768dc97-e09e-44fe-a985-37c97f1e208a', '2026-12-23 09:58:36', 0, NULL, '2026-11-23 15:28:36'),
('d1186ddd-56fd-4cf8-94e2-7c36fd565ee1', '85870daa-273e-49bf-a92d-05dc484317d0', '5e1fdd1c-6f15-4f52-8748-23c1398099a6', '2026-12-24 13:14:43', 0, NULL, '2026-11-24 18:44:43'),
('d235b8ad-48fd-400a-9ef3-d37e881e22f8', '85870daa-273e-49bf-a92d-05dc484317d0', '59ba3916-13b3-4f16-8f12-d1c5953add17', '2026-12-25 11:41:50', 0, NULL, '2026-11-25 17:11:50'),
('d5040f10-6dae-47dc-9b1f-ac33d27286f4', '85870daa-273e-49bf-a92d-05dc484317d0', '31811866-7ac6-4291-abfa-bdc57fde731a', '2026-12-24 13:11:28', 0, NULL, '2026-11-24 18:41:28'),
('da2e15d4-72df-4785-bf75-276b03d3550d', '9633ec5d-c723-4088-afb4-0c194c0adb67', '963e3eb1-02b1-4db1-ad0f-7cf56d1c018d', '2026-12-25 12:56:45', 1, '3632d6fe-c1b6-483f-897c-484b941c9d2e', '2026-11-25 18:26:45'),
('dab6568e-88eb-4530-ae41-a0dd1dedb3ed', '85870daa-273e-49bf-a92d-05dc484317d0', 'd0589547-b23d-4685-b3c2-fbb2b7f63b67', '2026-12-23 05:18:05', 0, NULL, '2026-11-23 10:48:05'),
('dd716ba5-2666-4bb6-ab94-e7377401aee0', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '237bddee-6693-4dcd-9c08-b723174d208c', '2026-12-25 09:44:02', 1, '59f7467d-391d-465f-9b46-73165b7661a6', '2026-11-25 15:14:02'),
('e22ff20f-1a13-44a8-88c9-e0bb9be0263e', '7f15959e-cb66-4e75-9d47-9fab74b256fc', '59f7467d-391d-465f-9b46-73165b7661a6', '2026-12-25 11:06:25', 1, 'ebee568a-e369-4959-ac47-a2f7dd9b6861', '2026-11-25 16:36:25'),
('e3269977-d931-4bbe-96fa-f23997737af1', '85870daa-273e-49bf-a92d-05dc484317d0', 'dc41040a-3fa9-4125-aec3-b4923d2bb19b', '2026-12-21 10:52:17', 1, '1943d215-38ee-483a-b242-289722127d31', '2026-11-21 16:22:17'),
('e441616b-695c-4bbe-877c-ad279242cc3a', '85870daa-273e-49bf-a92d-05dc484317d0', '14cd5543-7968-4baa-ba82-45b6c86da362', '2026-12-25 07:44:30', 1, 'a3546224-8bf5-4221-9b7e-19bb38d4b38a', '2026-11-25 13:14:30'),
('ecaa9d87-f079-4cc4-ab04-d4fe8c1c968c', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'faf87823-b071-4640-9098-2e3f8da2b42c', '2026-12-26 09:18:17', 0, NULL, '2026-11-26 14:48:17'),
('ed2b5979-8491-4330-b5a0-5818a3ed86e2', '85870daa-273e-49bf-a92d-05dc484317d0', 'f0a05183-a409-4761-9b36-3acf1ef410b0', '2026-12-25 09:45:04', 0, NULL, '2026-11-25 15:15:04'),
('ed378aaf-4444-4195-b2ae-2d08ba61a58c', '85870daa-273e-49bf-a92d-05dc484317d0', 'a3546224-8bf5-4221-9b7e-19bb38d4b38a', '2026-12-25 09:44:32', 1, 'bae87d93-aacd-4edd-92a8-4c64130d6f15', '2026-11-25 15:14:32'),
('efa9c7e7-de8c-4d0c-a934-9a065489dabd', '85870daa-273e-49bf-a92d-05dc484317d0', '7079ef9d-6296-4c69-9d90-cd80bbb9933f', '2026-12-25 10:05:36', 0, NULL, '2026-11-25 15:35:36'),
('efef4752-c215-4600-a429-10248f43b0ed', '85870daa-273e-49bf-a92d-05dc484317d0', 'cfc43f71-562e-4471-a4a3-67f9e18503de', '2026-12-24 12:58:27', 0, NULL, '2026-11-24 18:28:27'),
('f4b9ea03-685d-4150-8123-a414359b78a3', '85870daa-273e-49bf-a92d-05dc484317d0', 'cc206382-3845-493a-acf5-9a0ff641f207', '2026-12-26 04:36:03', 1, 'd518fefd-9d8f-4ff4-bb3a-e9d70a1d56f6', '2026-11-26 10:06:03'),
('f5fc8860-bb75-4c93-b013-e0dc4a49597a', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'ac493282-0574-4499-ae45-0edc7fb22ede', '2026-12-24 13:15:43', 0, NULL, '2026-11-24 18:45:43'),
('fa406346-ebaf-419c-acd5-8f1fff30fb50', '85870daa-273e-49bf-a92d-05dc484317d0', 'c1062bda-65dc-408e-8b6f-92c5475de41d', '2026-12-25 08:08:57', 0, NULL, '2026-11-25 13:38:57'),
('fb662e6d-0557-4f4c-af38-efc89ff64a68', 'b761dab5-2551-4550-8b96-bbb944b4200f', '4a485848-4c6a-4dfb-9d40-af39f7cbf6e4', '2026-12-23 11:12:28', 0, NULL, '2026-11-23 16:42:28'),
('fffb91c1-a42c-4219-9a58-1100b0132943', '85870daa-273e-49bf-a92d-05dc484317d0', '53be3c56-45ef-403d-82d1-72ad80b6bd05', '2026-12-21 09:49:40', 1, 'dc41040a-3fa9-4125-aec3-b4923d2bb19b', '2026-11-21 15:19:40');

-- --------------------------------------------------------

--
-- Table structure for table `scheduled_reports`
--

CREATE TABLE `scheduled_reports` (
  `id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `report_type` varchar(100) NOT NULL,
  `frequency` enum('daily','weekly','monthly','quarterly') NOT NULL DEFAULT 'monthly',
  `recipients` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL DEFAULT '[]' CHECK (json_valid(`recipients`)),
  `filters` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`filters`)),
  `last_run_at` datetime DEFAULT NULL,
  `next_run_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `skill_catalog`
--

CREATE TABLE `skill_catalog` (
  `id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `family` varchar(255) DEFAULT NULL,
  `category` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `proficiency_levels` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL DEFAULT '["beginner","intermediate","advanced","expert"]' CHECK (json_valid(`proficiency_levels`)),
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `credits` int(11) NOT NULL DEFAULT 10,
  `evidence_required` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `skill_catalog`
--

INSERT INTO `skill_catalog` (`id`, `name`, `family`, `category`, `description`, `proficiency_levels`, `is_active`, `created_by`, `created_at`, `updated_at`, `credits`, `evidence_required`) VALUES
('0d0ba74c-3caf-4f3f-b8ae-91da78a45fc9', 'AI Agent for Customer Service | Partners', '', '', '', '[\"beginner\", \"intermediate\", \"advanced\", \"expert\"]', 1, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 16:45:49', '2026-11-25 18:14:09', 20, 1),
('5ee2becb-9f2c-48a0-8857-e6a2d3151f16', 'Taking a Value Driven Approach Video | Partners', '', '', '', '[\"beginner\", \"intermediate\", \"advanced\", \"expert\"]', 1, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 16:42:50', '2026-11-25 18:14:14', 10, 0),
('eb481fe7-7c29-4bad-9e87-986377542938', 'Freshdesk Omni Overview | Partners', '', '', '', '[\"beginner\", \"intermediate\", \"advanced\", \"expert\"]', 1, '85870daa-273e-49bf-a92d-05dc484317d0', '2026-11-25 16:42:20', '2026-11-25 16:42:20', 10, 1);

-- --------------------------------------------------------

--
-- Table structure for table `system_settings`
--

CREATE TABLE `system_settings` (
  `key_name` varchar(100) NOT NULL,
  `value_data` varchar(500) NOT NULL,
  `description` text DEFAULT NULL,
  `updated_by` char(36) DEFAULT NULL,
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `system_settings`
--

INSERT INTO `system_settings` (`key_name`, `value_data`, `description`, `updated_by`, `updated_at`) VALUES
('credit_expiry_years', '3', 'Credits expire after this many years (0 = never expire)', NULL, '2026-06-20 14:23:30'),
('email_from_name', 'SGS Platform', 'Sender display name for emails', NULL, '2026-06-20 14:23:30'),
('smtp_host', '', 'SMTP server hostname (e.g. smtp.gmail.com)', NULL, '2026-06-20 14:43:42'),
('smtp_pass', '', 'SMTP password (stored encrypted in production)', NULL, '2026-06-20 14:43:42'),
('smtp_port', '587', 'SMTP server port', NULL, '2026-06-20 14:43:42'),
('smtp_tls', 'true', 'Use TLS for SMTP connection', NULL, '2026-06-20 14:43:42'),
('smtp_user', '', 'SMTP username/email', NULL, '2026-06-20 14:43:42');

-- --------------------------------------------------------

--
-- Table structure for table `user_badges`
--

CREATE TABLE `user_badges` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `badge_id` char(36) NOT NULL,
  `awarded_at` datetime NOT NULL DEFAULT current_timestamp(),
  `awarded_by` char(36) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_badges`
--

INSERT INTO `user_badges` (`id`, `user_id`, `badge_id`, `awarded_at`, `awarded_by`) VALUES
('b73c06d5-bc41-472a-8b78-538c710cc8d2', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'ed3a6405-8edd-44ae-a685-1d0e372f4e65', '2026-11-25 16:57:31', NULL),
('d486b430-0a19-46b8-a2fc-45319dc646b4', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'ed3a6405-8edd-44ae-a685-1d0e372f4e65', '2026-11-25 18:19:42', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `user_roles`
--

CREATE TABLE `user_roles` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `role` enum('admin','manager','employee','intern') NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_roles`
--

INSERT INTO `user_roles` (`id`, `user_id`, `role`, `created_at`) VALUES
('0d94cc2b-33ec-44fc-b059-8b9736cde64e', '5ccd137d-c6b5-4138-bed2-fab2edbf2a91', 'admin', '2026-11-25 15:46:33'),
('20307571-6064-4256-b592-204dd85d7688', '85870daa-273e-49bf-a92d-05dc484317d0', 'admin', '2026-06-11 21:55:06'),
('3354a715-7882-4183-bdd4-a059e0015913', 'cbdbd108-bdbf-4958-8062-841522cd5dd6', 'manager', '2026-11-23 11:10:13'),
('36b5a3c1-9137-4ccb-9bc3-e0be35d58f2b', 'b761dab5-2551-4550-8b96-bbb944b4200f', 'manager', '2026-11-27 09:49:52'),
('7064ffa9-2fb7-44ef-9ad1-ba06198763cb', 'd81cc7ad-8cd9-43ce-8760-667f19aea955', 'manager', '2026-11-23 11:11:28'),
('7839ea0f-4111-4e72-8d7d-067fc2df4397', '9633ec5d-c723-4088-afb4-0c194c0adb67', 'employee', '2026-11-23 11:04:55'),
('961e0357-9d3c-4526-9950-2906318ec5f7', '7f15959e-cb66-4e75-9d47-9fab74b256fc', 'manager', '2026-11-23 11:02:01'),
('d7d2ba95-c726-40de-92b8-d0a8293861fe', '0234c989-c3e5-4a04-93d9-2c6edeb5265b', 'intern', '2026-11-23 13:12:19');

-- --------------------------------------------------------

--
-- Stand-in structure for view `user_skills`
-- (See below for the actual view)
--
CREATE TABLE `user_skills` (
`user_id` char(36)
,`skill_name` varchar(255)
,`score` decimal(37,2)
,`skill_family` varchar(255)
,`skill_category` varchar(255)
,`evidence_count` bigint(21)
,`last_earned_at` datetime
);

-- --------------------------------------------------------

--
-- Structure for view `user_skills`
--
DROP TABLE IF EXISTS `user_skills`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `user_skills`  AS SELECT `a`.`user_id` AS `user_id`, `csm`.`skill_name` AS `skill_name`, sum(`csm`.`level_gain` * `csm`.`weightage`) AS `score`, max(`c`.`skill_family`) AS `skill_family`, max(`c`.`skill_category`) AS `skill_category`, count(`e`.`id`) AS `evidence_count`, coalesce(max(`e`.`reviewed_at`),max(`a`.`completed_at`)) AS `last_earned_at` FROM (((`assignments` `a` join `courses` `c` on(`c`.`id` = `a`.`course_id`)) join `course_skill_map` `csm` on(`csm`.`course_id` = `c`.`id`)) left join `evidence` `e` on(`e`.`assignment_id` = `a`.`id` and `e`.`status` = 'approved')) WHERE `a`.`status` = 'approved' GROUP BY `a`.`user_id`, `csm`.`skill_name` ;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `assets`
--
ALTER TABLE `assets`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `ix_assets_serial_number` (`serial_number`),
  ADD UNIQUE KEY `ix_assets_asset_tag` (`asset_tag`),
  ADD KEY `category_id` (`category_id`),
  ADD KEY `ix_assets_assigned_to` (`assigned_to`);

--
-- Indexes for table `asset_assignments`
--
ALTER TABLE `asset_assignments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `assigned_by` (`assigned_by`),
  ADD KEY `ix_asset_assignments_asset_id` (`asset_id`),
  ADD KEY `ix_asset_assignments_user_id` (`user_id`);

--
-- Indexes for table `asset_categories`
--
ALTER TABLE `asset_categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `asset_logs`
--
ALTER TABLE `asset_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `actor_id` (`actor_id`),
  ADD KEY `from_user_id` (`from_user_id`),
  ADD KEY `to_user_id` (`to_user_id`),
  ADD KEY `request_id` (`request_id`),
  ADD KEY `ix_asset_logs_asset_id` (`asset_id`);

--
-- Indexes for table `asset_requests`
--
ALTER TABLE `asset_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `ix_asset_requests_request_number` (`request_number`),
  ADD KEY `submitted_by` (`submitted_by`),
  ADD KEY `category_id` (`category_id`),
  ADD KEY `asset_id` (`asset_id`),
  ADD KEY `replacement_asset_id` (`replacement_asset_id`),
  ADD KEY `reviewed_by` (`reviewed_by`),
  ADD KEY `ix_asset_requests_user_id` (`user_id`);

--
-- Indexes for table `assignments`
--
ALTER TABLE `assignments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_course_user` (`course_id`,`user_id`),
  ADD KEY `assigned_by` (`assigned_by`),
  ADD KEY `idx_assignments_user` (`user_id`),
  ADD KEY `idx_assignments_status` (`status`);

--
-- Indexes for table `audit_log`
--
ALTER TABLE `audit_log`
  ADD PRIMARY KEY (`id`),
  ADD KEY `actor_id` (`actor_id`),
  ADD KEY `idx_audit_created` (`created_at`);

--
-- Indexes for table `badges`
--
ALTER TABLE `badges`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`),
  ADD KEY `created_by` (`created_by`);

--
-- Indexes for table `competency_matrix`
--
ALTER TABLE `competency_matrix`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_role_skill` (`role`,`skill_name`),
  ADD KEY `created_by` (`created_by`);

--
-- Indexes for table `courses`
--
ALTER TABLE `courses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `created_by` (`created_by`),
  ADD KEY `idx_courses_active` (`is_active`,`is_published`);

--
-- Indexes for table `course_fees`
--
ALTER TABLE `course_fees`
  ADD PRIMARY KEY (`course_id`),
  ADD KEY `updated_by` (`updated_by`);

--
-- Indexes for table `course_prerequisites`
--
ALTER TABLE `course_prerequisites`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_course_prereq` (`course_id`,`prerequisite_course_id`),
  ADD KEY `prerequisite_course_id` (`prerequisite_course_id`);

--
-- Indexes for table `course_skill_map`
--
ALTER TABLE `course_skill_map`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_course_skill` (`course_id`,`skill_name`),
  ADD KEY `idx_course_skill_course` (`course_id`),
  ADD KEY `fk_csm_skill` (`skill_id`);

--
-- Indexes for table `credit_ledger`
--
ALTER TABLE `credit_ledger`
  ADD PRIMARY KEY (`id`),
  ADD KEY `course_id` (`course_id`),
  ADD KEY `assignment_id` (`assignment_id`),
  ADD KEY `created_by` (`created_by`),
  ADD KEY `idx_credit_user_year` (`user_id`,`year`);

--
-- Indexes for table `credit_targets`
--
ALTER TABLE `credit_targets`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_scope_year_period` (`scope_type`,`scope_value`,`year`,`period`),
  ADD KEY `created_by` (`created_by`);

--
-- Indexes for table `departments`
--
ALTER TABLE `departments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`),
  ADD KEY `head_id` (`head_id`),
  ADD KEY `parent_id` (`parent_id`);

--
-- Indexes for table `email_automation_rules`
--
ALTER TABLE `email_automation_rules`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `event_trigger` (`event_trigger`),
  ADD KEY `idx_auto_trigger` (`event_trigger`);

--
-- Indexes for table `email_campaigns`
--
ALTER TABLE `email_campaigns`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_campaign_status` (`status`),
  ADD KEY `idx_campaign_scheduled` (`scheduled_at`);

--
-- Indexes for table `email_log`
--
ALTER TABLE `email_log`
  ADD PRIMARY KEY (`id`),
  ADD KEY `recipient_id` (`recipient_id`);

--
-- Indexes for table `email_templates`
--
ALTER TABLE `email_templates`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_template_category` (`category`);

--
-- Indexes for table `escalation_rules`
--
ALTER TABLE `escalation_rules`
  ADD PRIMARY KEY (`id`),
  ADD KEY `created_by` (`created_by`);

--
-- Indexes for table `evidence`
--
ALTER TABLE `evidence`
  ADD PRIMARY KEY (`id`),
  ADD KEY `reviewed_by` (`reviewed_by`),
  ADD KEY `idx_evidence_assignment` (`assignment_id`),
  ADD KEY `idx_evidence_user` (`user_id`);

--
-- Indexes for table `knowledge_comments`
--
ALTER TABLE `knowledge_comments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `post_id` (`post_id`),
  ADD KEY `author_id` (`author_id`);

--
-- Indexes for table `knowledge_posts`
--
ALTER TABLE `knowledge_posts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `author_id` (`author_id`),
  ADD KEY `course_id` (`course_id`);

--
-- Indexes for table `learning_pathways`
--
ALTER TABLE `learning_pathways`
  ADD PRIMARY KEY (`id`),
  ADD KEY `created_by` (`created_by`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_notifications_dedupe` (`user_id`,`kind`,`entity_id`),
  ADD KEY `idx_notifications_user_unread` (`user_id`,`created_at`);

--
-- Indexes for table `pathway_courses`
--
ALTER TABLE `pathway_courses`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_pathway_course` (`pathway_id`,`course_id`),
  ADD KEY `course_id` (`course_id`),
  ADD KEY `idx_pathway_courses_pathway` (`pathway_id`);

--
-- Indexes for table `profiles`
--
ALTER TABLE `profiles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `employee_code` (`employee_code`),
  ADD KEY `idx_profiles_manager` (`reporting_manager_id`),
  ADD KEY `idx_profiles_email` (`email`),
  ADD KEY `fk_profiles_collaborating_employee` (`collaborating_employee_id`);

--
-- Indexes for table `refresh_tokens`
--
ALTER TABLE `refresh_tokens`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `jti` (`jti`),
  ADD KEY `idx_rt_user` (`user_id`);

--
-- Indexes for table `scheduled_reports`
--
ALTER TABLE `scheduled_reports`
  ADD PRIMARY KEY (`id`),
  ADD KEY `created_by` (`created_by`);

--
-- Indexes for table `skill_catalog`
--
ALTER TABLE `skill_catalog`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_skill_name_family` (`name`,`family`),
  ADD KEY `created_by` (`created_by`);

--
-- Indexes for table `system_settings`
--
ALTER TABLE `system_settings`
  ADD PRIMARY KEY (`key_name`),
  ADD KEY `updated_by` (`updated_by`);

--
-- Indexes for table `user_badges`
--
ALTER TABLE `user_badges`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_badge` (`user_id`,`badge_id`),
  ADD KEY `badge_id` (`badge_id`),
  ADD KEY `awarded_by` (`awarded_by`),
  ADD KEY `idx_user_badges_user` (`user_id`);

--
-- Indexes for table `user_roles`
--
ALTER TABLE `user_roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_role` (`user_id`,`role`),
  ADD KEY `idx_user_roles_user` (`user_id`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `assets`
--
ALTER TABLE `assets`
  ADD CONSTRAINT `assets_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `asset_categories` (`id`),
  ADD CONSTRAINT `assets_ibfk_2` FOREIGN KEY (`assigned_to`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `asset_assignments`
--
ALTER TABLE `asset_assignments`
  ADD CONSTRAINT `asset_assignments_ibfk_1` FOREIGN KEY (`asset_id`) REFERENCES `assets` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `asset_assignments_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `asset_assignments_ibfk_3` FOREIGN KEY (`assigned_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `asset_logs`
--
ALTER TABLE `asset_logs`
  ADD CONSTRAINT `asset_logs_ibfk_1` FOREIGN KEY (`asset_id`) REFERENCES `assets` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `asset_logs_ibfk_2` FOREIGN KEY (`actor_id`) REFERENCES `profiles` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `asset_logs_ibfk_3` FOREIGN KEY (`from_user_id`) REFERENCES `profiles` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `asset_logs_ibfk_4` FOREIGN KEY (`to_user_id`) REFERENCES `profiles` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `asset_logs_ibfk_5` FOREIGN KEY (`request_id`) REFERENCES `asset_requests` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `asset_requests`
--
ALTER TABLE `asset_requests`
  ADD CONSTRAINT `asset_requests_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `asset_requests_ibfk_2` FOREIGN KEY (`submitted_by`) REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `asset_requests_ibfk_3` FOREIGN KEY (`category_id`) REFERENCES `asset_categories` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `asset_requests_ibfk_4` FOREIGN KEY (`asset_id`) REFERENCES `assets` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `asset_requests_ibfk_5` FOREIGN KEY (`replacement_asset_id`) REFERENCES `assets` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `asset_requests_ibfk_6` FOREIGN KEY (`reviewed_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `assignments`
--
ALTER TABLE `assignments`
  ADD CONSTRAINT `assignments_ibfk_1` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `assignments_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `assignments_ibfk_3` FOREIGN KEY (`assigned_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `audit_log`
--
ALTER TABLE `audit_log`
  ADD CONSTRAINT `audit_log_ibfk_1` FOREIGN KEY (`actor_id`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `badges`
--
ALTER TABLE `badges`
  ADD CONSTRAINT `badges_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `competency_matrix`
--
ALTER TABLE `competency_matrix`
  ADD CONSTRAINT `competency_matrix_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `courses`
--
ALTER TABLE `courses`
  ADD CONSTRAINT `courses_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `course_fees`
--
ALTER TABLE `course_fees`
  ADD CONSTRAINT `course_fees_ibfk_1` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `course_fees_ibfk_2` FOREIGN KEY (`updated_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `course_prerequisites`
--
ALTER TABLE `course_prerequisites`
  ADD CONSTRAINT `course_prerequisites_ibfk_1` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `course_prerequisites_ibfk_2` FOREIGN KEY (`prerequisite_course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `course_skill_map`
--
ALTER TABLE `course_skill_map`
  ADD CONSTRAINT `course_skill_map_ibfk_1` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_csm_skill` FOREIGN KEY (`skill_id`) REFERENCES `skill_catalog` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `credit_ledger`
--
ALTER TABLE `credit_ledger`
  ADD CONSTRAINT `credit_ledger_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `credit_ledger_ibfk_2` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `credit_ledger_ibfk_3` FOREIGN KEY (`assignment_id`) REFERENCES `assignments` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `credit_ledger_ibfk_4` FOREIGN KEY (`created_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `credit_targets`
--
ALTER TABLE `credit_targets`
  ADD CONSTRAINT `credit_targets_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `departments`
--
ALTER TABLE `departments`
  ADD CONSTRAINT `departments_ibfk_1` FOREIGN KEY (`head_id`) REFERENCES `profiles` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `departments_ibfk_2` FOREIGN KEY (`parent_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `email_log`
--
ALTER TABLE `email_log`
  ADD CONSTRAINT `email_log_ibfk_1` FOREIGN KEY (`recipient_id`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `escalation_rules`
--
ALTER TABLE `escalation_rules`
  ADD CONSTRAINT `escalation_rules_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `evidence`
--
ALTER TABLE `evidence`
  ADD CONSTRAINT `evidence_ibfk_1` FOREIGN KEY (`assignment_id`) REFERENCES `assignments` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `evidence_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `evidence_ibfk_3` FOREIGN KEY (`reviewed_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `knowledge_comments`
--
ALTER TABLE `knowledge_comments`
  ADD CONSTRAINT `knowledge_comments_ibfk_1` FOREIGN KEY (`post_id`) REFERENCES `knowledge_posts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `knowledge_comments_ibfk_2` FOREIGN KEY (`author_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `knowledge_posts`
--
ALTER TABLE `knowledge_posts`
  ADD CONSTRAINT `knowledge_posts_ibfk_1` FOREIGN KEY (`author_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `knowledge_posts_ibfk_2` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `learning_pathways`
--
ALTER TABLE `learning_pathways`
  ADD CONSTRAINT `learning_pathways_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `pathway_courses`
--
ALTER TABLE `pathway_courses`
  ADD CONSTRAINT `pathway_courses_ibfk_1` FOREIGN KEY (`pathway_id`) REFERENCES `learning_pathways` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `pathway_courses_ibfk_2` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `profiles`
--
ALTER TABLE `profiles`
  ADD CONSTRAINT `fk_profiles_collaborating_employee` FOREIGN KEY (`collaborating_employee_id`) REFERENCES `profiles` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `profiles_ibfk_1` FOREIGN KEY (`reporting_manager_id`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `refresh_tokens`
--
ALTER TABLE `refresh_tokens`
  ADD CONSTRAINT `refresh_tokens_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `scheduled_reports`
--
ALTER TABLE `scheduled_reports`
  ADD CONSTRAINT `scheduled_reports_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `skill_catalog`
--
ALTER TABLE `skill_catalog`
  ADD CONSTRAINT `skill_catalog_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `system_settings`
--
ALTER TABLE `system_settings`
  ADD CONSTRAINT `system_settings_ibfk_1` FOREIGN KEY (`updated_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `user_badges`
--
ALTER TABLE `user_badges`
  ADD CONSTRAINT `user_badges_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `user_badges_ibfk_2` FOREIGN KEY (`badge_id`) REFERENCES `badges` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `user_badges_ibfk_3` FOREIGN KEY (`awarded_by`) REFERENCES `profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `user_roles`
--
ALTER TABLE `user_roles`
  ADD CONSTRAINT `user_roles_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
