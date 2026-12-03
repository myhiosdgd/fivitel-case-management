-- FIVITEL Case Management - Nhóm 20
-- Relational schema theo báo cáo tổng mục 3.4.2 (17 bảng), cú pháp MySQL 8.
-- Prototype lưu dữ liệu trên Google Sheets; file này là bản thiết kế vật lý để đối chiếu ERD.

CREATE TABLE DEPARTMENT (
    Department_ID VARCHAR(20),
    Department_Name NVARCHAR(100) NOT NULL UNIQUE,
    Department_Active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (Department_ID)
);

CREATE TABLE ROLE (
    Role_ID VARCHAR(20),
    Role_Name NVARCHAR(50) NOT NULL UNIQUE,
    Role_Description VARCHAR(255) NULL,
    PRIMARY KEY (Role_ID)
);

CREATE TABLE CASE_TYPE (
    Type_ID VARCHAR(20),
    Type_Name NVARCHAR(50) NOT NULL UNIQUE,
    Type_Active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (Type_ID)
);

CREATE TABLE CASE_STATUS (
    Status_Code VARCHAR(40),
    Status_Name VARCHAR(50) NOT NULL,
    Is_Cancellable BOOLEAN NOT NULL DEFAULT FALSE,
    Is_SLA_Running BOOLEAN NOT NULL DEFAULT FALSE,
    Is_Final BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (Status_Code)
);

CREATE TABLE SKILL (
    Skill_Code VARCHAR(30),
    Skill_Name VARCHAR(100) NOT NULL UNIQUE,
    Skill_Active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (Skill_Code)
);

CREATE TABLE GUEST (
    Guest_ID VARCHAR(20),
    Guest_Name NVARCHAR(100) NULL,
    Guest_Phone VARCHAR(20) NULL,
    Guest_Email VARCHAR(100) NOT NULL,
    Room_Number VARCHAR(20) NOT NULL,
    Check_In_Date DATE NULL,
    Check_Out_Date DATE NULL,
    PRIMARY KEY (Guest_ID)
);

CREATE TABLE EMPLOYEE (
    Employee_ID VARCHAR(20),
    Department_ID VARCHAR(20) NOT NULL,
    Employee_Name NVARCHAR(100) NOT NULL,
    Level VARCHAR(20) NOT NULL DEFAULT 'OFFICIAL',
    Zone VARCHAR(20) NULL,
    Default_Shift VARCHAR(20) NULL,
    Max_Load INTEGER NOT NULL DEFAULT 3,
    Experience_Years DECIMAL(4,1) NULL DEFAULT 0,
    Available BOOLEAN NOT NULL DEFAULT TRUE,
    Employee_Active BOOLEAN NOT NULL DEFAULT TRUE,
    Last_Assigned_At DATETIME NULL,
    PRIMARY KEY (Employee_ID),
    FOREIGN KEY (Department_ID) REFERENCES DEPARTMENT(Department_ID)
);

CREATE TABLE EMPLOYEE_SHIFT (
    Shift_ID VARCHAR(20),
    Employee_ID VARCHAR(20) NOT NULL,
    Shift_Date DATE NOT NULL,
    Shift_Name VARCHAR(20) NOT NULL,
    Start_At DATETIME NOT NULL,
    End_At DATETIME NOT NULL,
    PRIMARY KEY (Shift_ID),
    FOREIGN KEY (Employee_ID) REFERENCES EMPLOYEE(Employee_ID)
);

CREATE TABLE USER_ACCOUNT (
    Account_ID VARCHAR(20),
    Employee_ID VARCHAR(20) NOT NULL UNIQUE,
    Role_ID VARCHAR(20) NOT NULL,
    Username VARCHAR(50) NOT NULL UNIQUE,
    Password_Hash VARCHAR(255) NOT NULL,
    Account_Email VARCHAR(100) NOT NULL,
    Account_Active BOOLEAN NOT NULL DEFAULT TRUE,
    Failed_Login_Count INTEGER NOT NULL DEFAULT 0,
    Locked_Until DATETIME NULL,
    Created_At DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (Account_ID),
    FOREIGN KEY (Employee_ID) REFERENCES EMPLOYEE(Employee_ID),
    FOREIGN KEY (Role_ID) REFERENCES ROLE(Role_ID)
);

CREATE TABLE CASE_CATEGORY (
    Category_ID VARCHAR(20),
    Type_ID VARCHAR(20) NOT NULL,
    Default_Department_ID VARCHAR(20) NOT NULL,
    Category_Name VARCHAR(100) NOT NULL UNIQUE,
    Category_Active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (Category_ID),
    FOREIGN KEY (Type_ID) REFERENCES CASE_TYPE(Type_ID),
    FOREIGN KEY (Default_Department_ID) REFERENCES DEPARTMENT(Department_ID)
);

CREATE TABLE SLA_POLICY (
    Policy_ID VARCHAR(20),
    Category_ID VARCHAR(20) NOT NULL UNIQUE,
    Priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    Resolution_Target_Min INTEGER NOT NULL,
    Response_Target_Min INTEGER NOT NULL DEFAULT 15,
    Warning_Percent INTEGER NOT NULL DEFAULT 80,
    Policy_Active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (Policy_ID),
    FOREIGN KEY (Category_ID) REFERENCES CASE_CATEGORY(Category_ID)
);

CREATE TABLE EMPLOYEE_SKILL (
    Employee_ID VARCHAR(20) NOT NULL,
    Skill_Code VARCHAR(30) NOT NULL,
    Skill_Level VARCHAR(20) NOT NULL DEFAULT 'PRIMARY',
    PRIMARY KEY (Employee_ID, Skill_Code),
    FOREIGN KEY (Employee_ID) REFERENCES EMPLOYEE(Employee_ID),
    FOREIGN KEY (Skill_Code) REFERENCES SKILL(Skill_Code)
);

CREATE TABLE CATEGORY_SKILL (
    Category_ID VARCHAR(20) NOT NULL,
    Skill_Code VARCHAR(30) NOT NULL,
    PRIMARY KEY (Category_ID, Skill_Code),
    FOREIGN KEY (Category_ID) REFERENCES CASE_CATEGORY(Category_ID),
    FOREIGN KEY (Skill_Code) REFERENCES SKILL(Skill_Code)
);

CREATE TABLE ASSIGNMENT_WEIGHT (
    Criterion_Code VARCHAR(10),
    Updated_By_Account_ID VARCHAR(20) NULL,
    Weight INTEGER NOT NULL,
    Updated_At DATETIME NULL,
    PRIMARY KEY (Criterion_Code),
    FOREIGN KEY (Updated_By_Account_ID) REFERENCES USER_ACCOUNT(Account_ID)
);

CREATE TABLE CASE_RECORD (
    Case_ID VARCHAR(20),
    Status_Code VARCHAR(40) NOT NULL,
    Guest_ID VARCHAR(20) NOT NULL,
    SLA_Policy_ID VARCHAR(20) NULL,
    Category_ID VARCHAR(20) NOT NULL,
    Related_Case_ID VARCHAR(20) NULL,
    Created_By_Account_ID VARCHAR(20) NULL,
    Assigned_Employee_ID VARCHAR(20) NULL,
    Assigned_Department_ID VARCHAR(20) NULL,
    Priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    Request_Content TEXT NOT NULL,
    Request_Channel VARCHAR(30) NOT NULL,
    Created_By_Type VARCHAR(20) NOT NULL,
    Created_At DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    Assignment_Score DECIMAL(5,2) NULL,
    Override_Reason TEXT NULL,
    SLA_Start_At DATETIME NULL,
    SLA_Due_At DATETIME NULL,
    First_SLA_Result VARCHAR(20) NULL,
    Completed_At DATETIME NULL,
    Closed_At DATETIME NULL,
    Resolution_Summary TEXT NULL,
    Closure_Note TEXT NULL,
    Dissatisfied_Flag BOOLEAN NOT NULL DEFAULT FALSE,
    Rework_Count INTEGER NOT NULL DEFAULT 0,
    Reopen_Count INTEGER NOT NULL DEFAULT 0,
    CHECK (Assigned_Employee_ID IS NULL AND Assigned_Department_ID IS NULL OR Assigned_Employee_ID IS NOT NULL AND Assigned_Department_ID IS NOT NULL),
    PRIMARY KEY (Case_ID),
    FOREIGN KEY (Status_Code) REFERENCES CASE_STATUS(Status_Code),
    FOREIGN KEY (Guest_ID) REFERENCES GUEST(Guest_ID),
    FOREIGN KEY (SLA_Policy_ID) REFERENCES SLA_POLICY(Policy_ID),
    FOREIGN KEY (Category_ID) REFERENCES CASE_CATEGORY(Category_ID),
    FOREIGN KEY (Related_Case_ID) REFERENCES CASE_RECORD(Case_ID),
    FOREIGN KEY (Created_By_Account_ID) REFERENCES USER_ACCOUNT(Account_ID),
    FOREIGN KEY (Assigned_Employee_ID) REFERENCES EMPLOYEE(Employee_ID),
    FOREIGN KEY (Assigned_Department_ID) REFERENCES DEPARTMENT(Department_ID)
);

CREATE TABLE CASE_HISTORY (
    History_ID INTEGER AUTO_INCREMENT,
    Old_Status_Code VARCHAR(40) NULL,
    New_Status_Code VARCHAR(40) NULL,
    Case_ID VARCHAR(20) NOT NULL,
    Actor_Account_ID VARCHAR(20) NULL,
    Action_Type VARCHAR(40) NOT NULL,
    Actor_Type VARCHAR(30) NOT NULL,
    Old_Employee_ID VARCHAR(20) NULL,
    New_Employee_ID VARCHAR(20) NULL,
    Action_At DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    Action_Detail TEXT NULL,
    PRIMARY KEY (History_ID),
    FOREIGN KEY (Old_Status_Code) REFERENCES CASE_STATUS(Status_Code),
    FOREIGN KEY (New_Status_Code) REFERENCES CASE_STATUS(Status_Code),
    FOREIGN KEY (Case_ID) REFERENCES CASE_RECORD(Case_ID),
    FOREIGN KEY (Actor_Account_ID) REFERENCES USER_ACCOUNT(Account_ID),
    FOREIGN KEY (Old_Employee_ID) REFERENCES EMPLOYEE(Employee_ID),
    FOREIGN KEY (New_Employee_ID) REFERENCES EMPLOYEE(Employee_ID)
);

CREATE TABLE CUSTOMER_FEEDBACK (
    Feedback_ID VARCHAR(20),
    Case_ID VARCHAR(20) NOT NULL UNIQUE,
    Rating INTEGER NOT NULL CHECK (Rating BETWEEN 1 AND 5),
    Feedback_Comment TEXT NULL,
    Submitted_At DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (Feedback_ID),
    FOREIGN KEY (Case_ID) REFERENCES CASE_RECORD(Case_ID)
);

-- Dữ liệu danh mục bắt buộc
INSERT INTO CASE_STATUS (Status_Code, Status_Name, Is_Cancellable, Is_SLA_Running, Is_Final) VALUES
('NEW','Mới tiếp nhận',TRUE,FALSE,FALSE),
('PENDING_ASSIGNMENT','Chờ phân công',TRUE,FALSE,FALSE),
('ASSIGNED','Đã phân công',FALSE,FALSE,FALSE),
('PROCESSING','Đang xử lý',FALSE,TRUE,FALSE),
('WAITING_CONFIRMATION','Chờ xác nhận hoàn tất',FALSE,FALSE,FALSE),
('COMPLETED','Hoàn tất',FALSE,FALSE,TRUE),
('CANCELLED','Đã hủy',FALSE,FALSE,TRUE);

INSERT INTO ASSIGNMENT_WEIGHT (Criterion_Code, Weight) VALUES
('T',30),('R',25),('K',20),('H',15),('V',10);
