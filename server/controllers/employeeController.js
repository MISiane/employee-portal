const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const { generateTempPassword, setMustChangePassword } = require('../utils/password');
const { isSupervisorReady } = require('../utils/schema');
const { requeueOrphanedRequests } = require('../utils/supervisors');
const { notifyMany, adminIds } = require('../utils/notify');

// When someone who supervises a department is deactivated, leave requests that
// were waiting only for them move on to the admin instead of sitting forever.
// Never blocks or fails the deactivation itself.
const releaseWaitingRequests = async () => {
  if (!isSupervisorReady()) return;
  try {
    const moved = await requeueOrphanedRequests(pool);
    if (moved > 0) {
      await notifyMany(
        await adminIds(),
        'leave_status',
        'Leave requests need your approval',
        `${moved} leave request(s) were waiting for a supervisor who is no longer active, so they now wait for you.`
      );
    }
  } catch (error) {
    console.error('Could not move waiting leave requests:', error.message);
  }
};

// Helper function to convert empty strings to null
const sanitizeValue = (value) => {
  if (value === '' || value === undefined) return null;
  return value;
};

// Helper function to sanitize date fields - SIMPLIFIED
const sanitizeDate = (value) => {
  if (value === '' || value === undefined || value === null) return null;
  
  // If it's a string in YYYY-MM-DD format, return as is
  if (typeof value === 'string') {
    // Extract just the date part
    const dateMatch = value.match(/^\d{4}-\d{2}-\d{2}/);
    if (dateMatch) {
      return dateMatch[0];
    }
  }
  
  return value;
};

// Helper function to sanitize numeric fields
const sanitizeNumber = (value) => {
  if (value === '' || value === undefined || value === null) return null;
  const num = parseFloat(value);
  return isNaN(num) ? null : num;
};


// Postgres unique-violation (23505) -> a clear 409 instead of a bare 500, now
// that raw error messages are no longer returned to the client.
const duplicateMessage = (error) => {
  if (error.code !== '23505') return null;
  const detail = String(error.constraint || error.detail || '');
  if (/employee_code/i.test(detail)) return 'Employee code already exists';
  if (/email/i.test(detail)) return 'Email already exists';
  return 'A record with the same unique value already exists';
};

// Get all employees with filters
const getEmployees = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }
  
  const { search, department, status, page = 1, limit = 10, sort = 'created_at', order = 'DESC'} = req.query;
  // `order` is interpolated into ORDER BY below, so only ever allow ASC or DESC
  const sortOrder = String(order).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
  const offset = (page - 1) * limit;
  
  try {
    let query = `
      SELECT u.id, u.email, u.role, u.is_active, u.last_login,
             ep.first_name, ep.last_name, ep.employee_code, ep.department, 
             ep.position, ep.phone, ep.hire_date, ep.salary,
             ep.address, ep.city, ep.state, ep.zip_code,
             ep.emergency_contact_name, ep.emergency_contact_phone,
             ep.sss_number, ep.philhealth_number, ep.pagibig_number, ep.tin_number,
             ep.employment_status,
             TO_CHAR(ep.date_of_birth, 'YYYY-MM-DD') as date_of_birth,
             TO_CHAR(ep.hire_date, 'YYYY-MM-DD') as hire_date
      FROM users u
      LEFT JOIN employee_profiles ep ON u.id = ep.user_id
      WHERE u.role = 'employee'
    `;
    const values = [];
    let paramCount = 1;
    
    if (search) {
      query += ` AND (ep.first_name ILIKE $${paramCount} OR ep.last_name ILIKE $${paramCount} OR u.email ILIKE $${paramCount} OR ep.employee_code ILIKE $${paramCount})`;
      values.push(`%${search}%`);
      paramCount++;
    }
    
    if (department) {
      query += ` AND ep.department = $${paramCount}`;
      values.push(department);
      paramCount++;
    }
    
    if (status === 'active') {
      query += ` AND u.is_active = true`;
    } else if (status === 'inactive') {
      query += ` AND u.is_active = false`;
    }

    let orderByClause = '';
    switch(sort) {
      case 'first_name':
        orderByClause = `ORDER BY ep.first_name ${sortOrder}, ep.last_name ${sortOrder}`;
        break;
      case 'last_name':
        orderByClause = `ORDER BY ep.last_name ${sortOrder}, ep.first_name ${sortOrder}`;
        break;
      case 'employee_code':
        orderByClause = `ORDER BY ep.employee_code ${sortOrder}`;
        break;
      case 'department':
        orderByClause = `ORDER BY ep.department ${sortOrder}`;
        break;
      case 'position':
        orderByClause = `ORDER BY ep.position ${sortOrder}`;
        break;
      case 'is_active':
        orderByClause = `ORDER BY u.is_active ${sortOrder}`;
        break;
      case 'hire_date':
        orderByClause = `ORDER BY ep.hire_date ${sortOrder}`;
        break;
      case 'email':
        orderByClause = `ORDER BY u.email ${sortOrder}`;
        break;
      default:
        orderByClause = `ORDER BY ep.created_at DESC, ep.employee_code ASC`;
    }
    
    query += ` ${orderByClause} LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);
    
    const result = await pool.query(query, values);
    
    let countQuery = `
      SELECT COUNT(*) FROM users u
      LEFT JOIN employee_profiles ep ON u.id = ep.user_id
      WHERE u.role = 'employee'
    `;
    const countValues = [];
    let countParamCount = 1;
    
    if (search) {
      countQuery += ` AND (ep.first_name ILIKE $${countParamCount} OR ep.last_name ILIKE $${countParamCount} OR u.email ILIKE $${countParamCount} OR ep.employee_code ILIKE $${countParamCount})`;
      countValues.push(`%${search}%`);
      countParamCount++;
    }
    if (department) {
      countQuery += ` AND ep.department = $${countParamCount}`;
      countValues.push(department);
    }

    // Keep the count consistent with the list query's status filter
    if (status === 'active') {
      countQuery += ` AND u.is_active = true`;
    } else if (status === 'inactive') {
      countQuery += ` AND u.is_active = false`;
    }
    
    const countResult = await pool.query(countQuery, countValues);
    const total = parseInt(countResult.rows[0].count);
    
    res.json({
      employees: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error in getEmployees:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get single employee by ID
const getEmployeeById = async (req, res) => {
  const { id } = req.params;
  
  try {
    if (req.user.role !== 'admin' && parseInt(id) !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const result = await pool.query(
      `SELECT 
        u.id, 
        u.email, 
        u.role, 
        u.is_active, 
        u.last_login, 
        u.created_at, 
        u.updated_at,
        u.avatar_url,
        u.avatar_filename,
        u.avatar_uploaded_at,
        ep.user_id as ep_user_id,
        ep.first_name, 
        ep.last_name, 
        ep.employee_code, 
        ep.department, 
        ep.position, 
        ep.phone, 
        ep.address, 
        ep.city, 
        ep.state, 
        ep.zip_code,
        ep.date_of_birth,
        ep.hire_date,
        ep.employment_status,
        ep.probationary_end_date,
        ep.regularization_date,
        ep.sss_number,
        ep.philhealth_number,
        ep.pagibig_number,
        ep.tin_number,
        ep.emergency_contact_name,
        ep.emergency_contact_phone,
        ep.gender,
        ep.avatar_config,
        ep.created_at as profile_created_at,
        ep.updated_at as profile_updated_at,
        to_jsonb(ep)->>'about_me' AS about_me,
        TO_CHAR(ep.date_of_birth, 'YYYY-MM-DD') as date_of_birth_formatted,
        TO_CHAR(ep.hire_date, 'YYYY-MM-DD') as hire_date_formatted,
        TO_CHAR(ep.regularization_date, 'YYYY-MM-DD') as regularization_date_formatted,
        TO_CHAR(ep.probationary_end_date, 'YYYY-MM-DD') as probationary_end_date_formatted
      FROM users u
      LEFT JOIN employee_profiles ep ON u.id = ep.user_id
      WHERE u.id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    // Create a clean response object
    const profile = {
      id: result.rows[0].id,
      email: result.rows[0].email,
      role: result.rows[0].role,
      is_active: result.rows[0].is_active,
      last_login: result.rows[0].last_login,
      created_at: result.rows[0].created_at,
      updated_at: result.rows[0].updated_at,
      avatar_url: result.rows[0].avatar_url,
      avatar_filename: result.rows[0].avatar_filename,
      avatar_uploaded_at: result.rows[0].avatar_uploaded_at,
      first_name: result.rows[0].first_name,
      last_name: result.rows[0].last_name,
      employee_code: result.rows[0].employee_code,
      department: result.rows[0].department,
      position: result.rows[0].position,
      phone: result.rows[0].phone,
      address: result.rows[0].address,
      city: result.rows[0].city,
      state: result.rows[0].state,
      zip_code: result.rows[0].zip_code,
      date_of_birth: result.rows[0].date_of_birth_formatted || result.rows[0].date_of_birth,
      hire_date: result.rows[0].hire_date_formatted || result.rows[0].hire_date,
      employment_status: result.rows[0].employment_status,
      probationary_end_date: result.rows[0].probationary_end_date_formatted || result.rows[0].probationary_end_date,
      regularization_date: result.rows[0].regularization_date_formatted || result.rows[0].regularization_date,
      sss_number: result.rows[0].sss_number,
      philhealth_number: result.rows[0].philhealth_number,
      pagibig_number: result.rows[0].pagibig_number,
      tin_number: result.rows[0].tin_number,
      emergency_contact_name: result.rows[0].emergency_contact_name,
      emergency_contact_phone: result.rows[0].emergency_contact_phone,
      gender: result.rows[0].gender || '',
      avatar_config: result.rows[0].avatar_config || null,
      about_me: result.rows[0].about_me || '',
    };
    
    
    res.json(profile);
  } catch (error) {
    console.error('Error in getEmployeeById:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

/// Create new employee
const createEmployee = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }
  
  const {
    email,
    first_name,
    last_name,
    employee_code,
    department,
    position,
    phone,
    hire_date,
    date_of_birth,  // ← ADD THIS
    salary,
    address,
    city,
    state,
    zip_code,
    emergency_contact_name,
    emergency_contact_phone,
    sss_number,
    philhealth_number,
    pagibig_number,
    tin_number,
    employment_status,
    regularization_date,
    probationary_end_date,
    role = 'employee'
  } = req.body;
  
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const emailCheck = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    
    if (emailCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Email already exists' });
    }
    
    const tempPassword = generateTempPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, 10);
    
    const userResult = await client.query(
      `INSERT INTO users (email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, role, is_active`,
      [email.toLowerCase(), hashedPassword, role, true]
    );
    
    const user = userResult.rows[0];
    
    let empCode = sanitizeValue(employee_code);
    if (!empCode) {
      const count = await client.query('SELECT COUNT(*) FROM employee_profiles');
      const num = parseInt(count.rows[0].count) + 1;
      empCode = `EMP${String(num).padStart(4, '0')}`;
    }
    
  const profileResult = await client.query(
  `INSERT INTO employee_profiles (
    user_id, first_name, last_name, employee_code, department,
    position, phone, hire_date, date_of_birth, salary, address, city,
    state, zip_code, emergency_contact_name, emergency_contact_phone,
    sss_number, philhealth_number, pagibig_number, tin_number,
    employment_status, regularization_date, probationary_end_date
  ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)
  RETURNING *`,
  [
    user.id, first_name, last_name, empCode,
    sanitizeValue(department), sanitizeValue(position), sanitizeValue(phone),
    sanitizeDate(hire_date), sanitizeDate(date_of_birth), sanitizeNumber(salary), sanitizeValue(address),
    sanitizeValue(city), sanitizeValue(state), sanitizeValue(zip_code),
    sanitizeValue(emergency_contact_name), sanitizeValue(emergency_contact_phone),
    sanitizeValue(sss_number), sanitizeValue(philhealth_number),
    sanitizeValue(pagibig_number), sanitizeValue(tin_number),
    sanitizeValue(employment_status) || 'regular',
    sanitizeDate(regularization_date),
    sanitizeDate(probationary_end_date)
  ]
);
    
    // No leave_balances row is created here: HR assigns balances by hand (a
    // missing row reads as 0) so new hires start at 0 like everyone else.
    await client.query('COMMIT');
    await setMustChangePassword(pool, user.id, true);
    
    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      },
      profile: profileResult.rows[0],
      tempPassword
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error in createEmployee:', error);
    const dup = duplicateMessage(error);
    if (dup) return res.status(409).json({ error: dup });
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
};

// Update employee
const updateEmployee = async (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  
  try {
    if (req.user.role !== 'admin' && parseInt(id) !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const employeeCheck = await pool.query(
      'SELECT id FROM users WHERE id = $1',
      [id]
    );
    
    if (employeeCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    // Update users table (admin only)
    if (req.user.role === 'admin') {
      const userUpdates = [];
      const userValues = [];
      let userParamCount = 1;
      
      if (updates.email !== undefined) {
        userUpdates.push(`email = $${userParamCount}`);
        userValues.push(updates.email.toLowerCase());
        userParamCount++;
      }
      
      if (updates.is_active !== undefined) {
        userUpdates.push(`is_active = $${userParamCount}`);
        userValues.push(updates.is_active);
        userParamCount++;
      }
      
      if (updates.role !== undefined && updates.role !== 'admin') {
        userUpdates.push(`role = $${userParamCount}`);
        userValues.push(updates.role);
        userParamCount++;
      }
      
      if (userUpdates.length > 0) {
        userUpdates.push(`updated_at = CURRENT_TIMESTAMP`);
        userValues.push(id);
        await pool.query(
          `UPDATE users SET ${userUpdates.join(', ')} WHERE id = $${userParamCount}`,
          userValues
        );
        if (updates.is_active === false) await releaseWaitingRequests();
      }
    }
    
    // Update employee_profiles - Include ALL fields including government IDs
    const profileUpdates = [];
    const profileValues = [];
    let profileParamCount = 1;
    
    // List all fields that can be updated in employee_profiles
    const profileFields = [
      'first_name', 'last_name', 'employee_code', 'department',
      'position', 'phone', 'hire_date', 'salary', 'address', 'city',
      'state', 'zip_code', 'emergency_contact_name', 'emergency_contact_phone',
      'sss_number', 'philhealth_number', 'pagibig_number', 'tin_number',
      'employment_status', 'regularization_date', 'probationary_end_date',
      'date_of_birth'  // ← ADD THIS
    ];
    
    // Employees may only change contact/ID details on their own record.
    // Job and pay fields (salary, department, position, employment status,
    // employee code, hire date, ...) stay admin-only.
    const selfEditableFields = [
      'phone', 'address', 'city', 'state', 'zip_code',
      'emergency_contact_name', 'emergency_contact_phone',
      'sss_number', 'philhealth_number', 'pagibig_number', 'tin_number',
      'date_of_birth'
    ];
    const allowedProfileFields = req.user.role === 'admin'
      ? profileFields
      : profileFields.filter((field) => selfEditableFields.includes(field));

    for (const field of allowedProfileFields) {
  if (updates[field] !== undefined) {
    let value = updates[field];
    
    // For date fields, just use the sanitized value without casting
if (field === 'hire_date' || field === 'regularization_date' || field === 'probationary_end_date' || field === 'date_of_birth') {
  value = sanitizeDate(value);
  // Don't add ::DATE, just use the value as is
} else if (field === 'salary') {
  value = sanitizeNumber(value);
} else {
  value = sanitizeValue(value);
}

profileUpdates.push(`${field} = $${profileParamCount}`);
profileValues.push(value);
profileParamCount++;
  }
}
    if (profileUpdates.length > 0) {
      profileUpdates.push(`updated_at = CURRENT_TIMESTAMP`);
      profileValues.push(id);
      
      const query = `
        UPDATE employee_profiles 
        SET ${profileUpdates.join(', ')}
        WHERE user_id = $${profileParamCount}
        RETURNING *
      `;
      
      const profileResult = await pool.query(query, profileValues);
      
      const userResult = await pool.query(
        'SELECT id, email, role, is_active FROM users WHERE id = $1',
        [id]
      );
      
      res.json({
        user: userResult.rows[0],
        profile: profileResult.rows[0]
      });
    } else {
      const userResult = await pool.query(
        'SELECT id, email, role, is_active FROM users WHERE id = $1',
        [id]
      );
      res.json({
        user: userResult.rows[0],
        profile: null
      });
    }
  } catch (error) {
    console.error('Error in updateEmployee:', error);
    const dup = duplicateMessage(error);
    if (dup) return res.status(409).json({ error: dup });
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete employee (soft delete)
const deleteEmployee = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }
  
  const { id } = req.params;
  
  try {
    const result = await pool.query(
      'UPDATE users SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND role = $2 RETURNING id',
      [id, 'employee']
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    await releaseWaitingRequests();

    res.json({ message: 'Employee deactivated successfully' });
  } catch (error) {
    console.error('Error in deleteEmployee:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get all departments
const getDepartments = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM departments ORDER BY name'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error in getDepartments:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get employee statistics for dashboard
const getEmployeeStats = async (req, res) => {
  try {
    const totalQuery = await pool.query(
      'SELECT COUNT(*) FROM users WHERE role = $1',
      ['employee']
    );
    
    const activeQuery = await pool.query(
      'SELECT COUNT(*) FROM users WHERE role = $1 AND is_active = true',
      ['employee']
    );
    
    const newThisMonthQuery = await pool.query(
      `SELECT COUNT(*) FROM users 
       WHERE role = $1 
       AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM CURRENT_DATE)
       AND EXTRACT(MONTH FROM created_at) = EXTRACT(MONTH FROM CURRENT_DATE)`,
      ['employee']
    );
    
    const departmentQuery = await pool.query(`
      SELECT 
        COALESCE(department, 'Unassigned') as department,
        COUNT(*) as count
      FROM employee_profiles ep
      WHERE ep.user_id IN (SELECT id FROM users WHERE role = 'employee')
      GROUP BY department
      ORDER BY department
    `);
    
    res.json({
      total: parseInt(totalQuery.rows[0].count),
      active: parseInt(activeQuery.rows[0].count),
      newThisMonth: parseInt(newThisMonthQuery.rows[0].count),
      byDepartment: departmentQuery.rows
    });
  } catch (error) {
    console.error('Error in getEmployeeStats:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get department distribution with counts
const getDepartmentDistribution = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        COALESCE(ep.department, 'Unassigned') as department,
        COUNT(ep.id) as count
      FROM employee_profiles ep
      WHERE ep.user_id IN (SELECT id FROM users WHERE role = 'employee')
      GROUP BY ep.department
      ORDER BY 
        CASE WHEN ep.department IS NULL THEN 1 ELSE 0 END,
        ep.department
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error in getDepartmentDistribution:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Update employee profile (for employees to update their own info)
// Short free-text "about me" shown on the Meet the Team card. Employees edit only their own.
const ABOUT_ME_MAX = 300;
const updateAboutMe = async (req, res) => {
  const raw = req.body?.about_me;
  if (raw !== undefined && raw !== null && typeof raw !== 'string') {
    return res.status(400).json({ error: 'About me must be text' });
  }
  const text = (raw || '').replace(/\r\n/g, '\n').trim();
  if (text.length > ABOUT_ME_MAX) {
    return res.status(400).json({ error: `About me must be ${ABOUT_ME_MAX} characters or fewer` });
  }
  try {
    const result = await pool.query(
      'UPDATE employee_profiles SET about_me = $2, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1 RETURNING user_id',
      [req.user.id, text || null]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Employee profile not found' });
    }
    res.json({ success: true, about_me: text });
  } catch (error) {
    console.error('Error in updateAboutMe:', error);
    res.status(500).json({ error: 'Could not save. Please try again.' });
  }
};

const updateProfile = async (req, res) => {
  const userId = req.user.id;
  const updates = req.body;
  
  const allowedUpdateFields = [
    'phone',
    'address',
    'city',
    'state',
    'zip_code',
    'emergency_contact_name',
    'emergency_contact_phone',
    'sss_number',
    'philhealth_number',
    'pagibig_number',
    'tin_number',
    'gender'
  ];
  
  const adminOnlyFields = [
    'first_name',
    'last_name',
    'email',
    'employee_code',
    'department',
    'position',
    'hire_date',
    'salary',
    'role',
    'is_active'
  ];
  
  try {
    const employeeCheck = await pool.query(
      `SELECT u.id, u.email, u.role, u.is_active,
              ep.*
       FROM users u
       LEFT JOIN employee_profiles ep ON u.id = ep.user_id
       WHERE u.id = $1`,
      [userId]
    );
    
    if (employeeCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    for (const field of adminOnlyFields) {
      if (updates[field] !== undefined && req.user.role !== 'admin') {
        delete updates[field];
      }
    }
    
    const profileUpdates = [];
    const profileValues = [];
    let profileParamCount = 1;
    
    for (const field of allowedUpdateFields) {
      if (updates[field] !== undefined) {
        let value = updates[field];
        value = sanitizeValue(value);
        
        profileUpdates.push(`${field} = $${profileParamCount}`);
        profileValues.push(value);
        profileParamCount++;
      }
    }
    
    if (profileUpdates.length > 0) {
      profileUpdates.push(`updated_at = CURRENT_TIMESTAMP`);
      profileValues.push(userId);
      
      await pool.query(
        `UPDATE employee_profiles 
         SET ${profileUpdates.join(', ')}
         WHERE user_id = $${profileParamCount}`,
        profileValues
      );
    }
    
    if (req.user.role === 'admin') {
      const userUpdates = [];
      const userValues = [];
      let userParamCount = 1;
      
      for (const field of adminOnlyFields) {
        if (updates[field] !== undefined && field !== 'first_name' && field !== 'last_name') {
          if (field === 'email') {
            userUpdates.push(`email = $${userParamCount}`);
            userValues.push(updates[field].toLowerCase());
            userParamCount++;
          } else if (field === 'is_active') {
            userUpdates.push(`is_active = $${userParamCount}`);
            userValues.push(updates[field]);
            userParamCount++;
          } else if (field === 'role') {
            userUpdates.push(`role = $${userParamCount}`);
            userValues.push(updates[field]);
            userParamCount++;
          }
        }
      }
      
      if (userUpdates.length > 0) {
        userUpdates.push(`updated_at = CURRENT_TIMESTAMP`);
        userValues.push(userId);
        await pool.query(
          `UPDATE users SET ${userUpdates.join(', ')} WHERE id = $${userParamCount}`,
          userValues
        );
      }
      
      if (updates.first_name !== undefined || updates.last_name !== undefined) {
        const nameUpdates = [];
        const nameValues = [];
        let nameParamCount = 1;
        
        if (updates.first_name !== undefined) {
          nameUpdates.push(`first_name = $${nameParamCount}`);
          nameValues.push(updates.first_name);
          nameParamCount++;
        }
        
        if (updates.last_name !== undefined) {
          nameUpdates.push(`last_name = $${nameParamCount}`);
          nameValues.push(updates.last_name);
          nameParamCount++;
        }
        
        if (nameUpdates.length > 0) {
          nameValues.push(userId);
          await pool.query(
            `UPDATE employee_profiles 
             SET ${nameUpdates.join(', ')}, updated_at = CURRENT_TIMESTAMP
             WHERE user_id = $${nameParamCount}`,
            nameValues
          );
        }
      }
    }
    
    const updatedResult = await pool.query(
      `SELECT u.id, u.email, u.role, u.is_active, u.last_login,
              ep.*
       FROM users u
       LEFT JOIN employee_profiles ep ON u.id = ep.user_id
       WHERE u.id = $1`,
      [userId]
    );
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedResult.rows[0]
    });
  } catch (error) {
    console.error('Error in updateProfile:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get upcoming birthdays for dashboard
const getUpcomingBirthdays = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        ep.first_name,
        ep.last_name,
        ep.department,
        ep.date_of_birth,
        ep.employee_code,
        EXTRACT(DAY FROM ep.date_of_birth) as birth_day,
        EXTRACT(MONTH FROM ep.date_of_birth) as birth_month
      FROM employee_profiles ep
      WHERE ep.user_id IN (SELECT id FROM users WHERE role = 'employee')
        AND ep.date_of_birth IS NOT NULL
      ORDER BY 
        EXTRACT(MONTH FROM ep.date_of_birth),
        EXTRACT(DAY FROM ep.date_of_birth)
    `);
    
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentDay = today.getDate();
    
    const upcomingBirthdays = result.rows
      .map(emp => {
        const birthMonth = parseInt(emp.birth_month);
        const birthDay = parseInt(emp.birth_day);
        
        let isUpcoming = false;
        let daysUntil = 0;
        
        if (birthMonth > currentMonth) {
          const birthDate = new Date(today.getFullYear(), birthMonth - 1, birthDay);
          daysUntil = Math.ceil((birthDate - today) / (1000 * 60 * 60 * 24));
          isUpcoming = daysUntil <= 30;
        } else if (birthMonth === currentMonth && birthDay >= currentDay) {
          const birthDate = new Date(today.getFullYear(), birthMonth - 1, birthDay);
          daysUntil = Math.ceil((birthDate - today) / (1000 * 60 * 60 * 24));
          isUpcoming = daysUntil <= 30;
        } else if (birthMonth < currentMonth) {
          const birthDate = new Date(today.getFullYear() + 1, birthMonth - 1, birthDay);
          daysUntil = Math.ceil((birthDate - today) / (1000 * 60 * 60 * 24));
          isUpcoming = daysUntil <= 30;
        }
        
        if (isUpcoming) {
          let dateText = '';
          if (daysUntil === 0) dateText = 'Today';
          else if (daysUntil === 1) dateText = 'Tomorrow';
          else if (daysUntil < 7) dateText = `In ${daysUntil} days`;
          else dateText = `In ${Math.ceil(daysUntil / 7)} weeks`;
          
          return {
            name: `${emp.first_name} ${emp.last_name}`,
            department: emp.department,
            date: dateText,
            avatar: `${emp.first_name.charAt(0)}${emp.last_name.charAt(0)}`,
            daysUntil: daysUntil,
            birthDate: `${emp.birth_month}/${emp.birth_day}`
          };
        }
        return null;
      })
      .filter(b => b !== null)
      .sort((a, b) => a.daysUntil - b.daysUntil)
      .slice(0, 5);
    
    res.json(upcomingBirthdays);
  } catch (error) {
    console.error('Error getting upcoming birthdays:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

const getTodayBirthdays = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        u.id, 
        u.avatar_url,
        ep.first_name, 
        ep.last_name, 
        ep.position,
        ep.department,
        ep.employee_code,
        ep.gender,
        ep.avatar_config
      FROM users u
      LEFT JOIN employee_profiles ep ON u.id = ep.user_id
      WHERE u.is_active = true 
        AND ep.date_of_birth IS NOT NULL
        AND u.role = 'employee'
        AND EXTRACT(MONTH FROM ep.date_of_birth) = EXTRACT(MONTH FROM CURRENT_DATE)
        AND EXTRACT(DAY FROM ep.date_of_birth) = EXTRACT(DAY FROM CURRENT_DATE)
      ORDER BY ep.first_name
    `);
    
    res.json({ 
      success: true,
      birthdays: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching today\'s birthdays:', error);
    res.status(500).json({ error: 'Server error' });
  }
};


// Reset employee password (admin only)
const resetEmployeePassword = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }
  
  const { id } = req.params;
  
  try {
    // Check if employee exists
    const employeeCheck = await pool.query(
      `SELECT u.id, u.email, ep.first_name, ep.last_name 
       FROM users u
       LEFT JOIN employee_profiles ep ON u.id = ep.user_id
       WHERE u.id = $1 AND u.role = 'employee'`,
      [id]
    );
    
    if (employeeCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    const employee = employeeCheck.rows[0];
    
    // Generate a new temporary password (cryptographically random, 12 characters)
    const tempPassword = generateTempPassword();
    
    // Hash the new password
    const hashedPassword = await bcrypt.hash(tempPassword, 10);
    
    // Update the password
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [hashedPassword, id]
    );
    await setMustChangePassword(pool, id, true);
    await require('./passwordRequestController').markDone(id, req.user.id);
    
    res.json({
      success: true,
      message: 'Password reset successfully',
      temporary_password: tempPassword,
      employee_name: `${employee.first_name} ${employee.last_name}`,
      employee_email: employee.email
    });
  } catch (error) {
    console.error('Error in resetEmployeePassword:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get employee by employee code (for HR/Admin lookup)
const getEmployeeByCode = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }
  
  const { employeeCode } = req.params;
  
  try {
    const result = await pool.query(
      `SELECT u.id, u.email, u.role, u.is_active,
              ep.first_name, ep.last_name, ep.employee_code, ep.department, ep.position
       FROM users u
       LEFT JOIN employee_profiles ep ON u.id = ep.user_id
       WHERE ep.employee_code = $1 AND u.role = 'employee'`,
      [employeeCode]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error in getEmployeeByCode:', error);
    res.status(500).json({ error: 'Server error' });
  }
};


// Get birthday comments
const getBirthdayComments = async (req, res) => {
  const { userId } = req.params;
  
  try {
    const result = await pool.query(
      `SELECT 
        bc.*,
        ep.first_name as commenter_first_name,
        ep.last_name as commenter_last_name,
        ep.employee_code as commenter_code,
        ep.department as commenter_department,
        ep.gender as commenter_gender,
        ep.avatar_config as commenter_avatar_config,
        u.avatar_url as commenter_avatar_url
      FROM birthday_comments bc
      LEFT JOIN users u ON bc.commenter_id = u.id
      LEFT JOIN employee_profiles ep ON u.id = ep.user_id
      WHERE bc.birthday_person_id = $1
      ORDER BY bc.created_at DESC`,
      [userId]
    );
    
    res.json({ 
      success: true, 
      comments: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching birthday comments:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Add a birthday comment
const addBirthdayComment = async (req, res) => {
  const { userId } = req.params;
  const { comment } = req.body;
  const commenterId = req.user.id;
  
  
  if (!comment || comment.trim() === '') {
    return res.status(400).json({ error: 'Comment cannot be empty' });
  }
  
  if (comment.length > 500) {
    return res.status(400).json({ error: 'Comment too long (max 500 characters)' });
  }
  
  try {
    // Check if birthday person exists
    const userCheck = await pool.query(
      'SELECT id FROM users WHERE id = $1 AND is_active = true',
      [userId]
    );
    
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Insert comment
const result = await pool.query(
  `INSERT INTO birthday_comments (birthday_person_id, commenter_id, comment, created_at)
   VALUES ($1, $2, $3, (NOW() AT TIME ZONE 'Asia/Manila'))
   RETURNING *`,
  [userId, commenterId, comment.trim()]
);
    
    // Get commenter info from employee_profiles
    const commenterInfo = await pool.query(
      `SELECT first_name, last_name, employee_code, department
       FROM employee_profiles 
       WHERE user_id = $1`,
      [commenterId]
    );
    
    res.json({ 
      success: true, 
      comment: {
        ...result.rows[0],
        commenter_first_name: commenterInfo.rows[0]?.first_name || 'Unknown',
        commenter_last_name: commenterInfo.rows[0]?.last_name || 'User',
        commenter_code: commenterInfo.rows[0]?.employee_code,
        commenter_department: commenterInfo.rows[0]?.department
      },
      message: 'Birthday wish posted! 🎉'
    });
  } catch (error) {
    console.error('Error adding birthday comment:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete a birthday comment (optional - for moderation)
const deleteBirthdayComment = async (req, res) => {
  const { commentId } = req.params;
  
  try {
    // Check if user is admin or the commenter
    const comment = await pool.query(
      'SELECT commenter_id FROM birthday_comments WHERE id = $1',
      [commentId]
    );
    
    if (comment.rows.length === 0) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    
    if (req.user.role !== 'admin' && comment.rows[0].commenter_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    await pool.query('DELETE FROM birthday_comments WHERE id = $1', [commentId]);
    
    res.json({ success: true, message: 'Comment deleted' });
  } catch (error) {
    console.error('Error deleting birthday comment:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

const getEmployeeDirectory = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.avatar_url,
              ep.first_name, ep.last_name, ep.employee_code, ep.department, ep.position, ep.date_of_birth, ep.hire_date,
              ep.gender, ep.avatar_config,
              ep.high_five_count,
              to_jsonb(ep)->>'about_me' AS about_me,
              EXTRACT(YEAR FROM AGE(CURRENT_DATE, ep.hire_date)) as years_at_company,
              EXTRACT(MONTH FROM AGE(CURRENT_DATE, ep.hire_date)) as months_at_company
       FROM users u
       LEFT JOIN employee_profiles ep ON u.id = ep.user_id
       WHERE u.is_active = true AND u.role = 'employee'
       ORDER BY ep.department, ep.first_name`
    );
    
    // Format tenure for each employee
    const formattedResult = result.rows.map(emp => {
      const years = parseInt(emp.years_at_company) || 0;
      const months = parseInt(emp.months_at_company) || 0;
      
      let tenureText = '';
      if (years > 0 && months > 0) {
        tenureText = `${years} year${years > 1 ? 's' : ''}, ${months} month${months > 1 ? 's' : ''}`;
      } else if (years > 0) {
        tenureText = `${years} year${years > 1 ? 's' : ''}`;
      } else if (months > 0) {
        tenureText = `${months} month${months > 1 ? 's' : ''}`;
      } else if (emp.hire_date) {
        tenureText = 'Less than 1 month';
      } else {
        tenureText = 'Not specified';
      }
      
      return {
        ...emp,
        tenure: tenureText,
        years_at_company: years,
        months_at_company: months,
        high_five_count: parseInt(emp.high_five_count) || 0
      };
    });
    
    res.json(formattedResult);
  } catch (error) {
    console.error('Error fetching employee directory:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Give a high-five to a colleague
const giveHighFive = async (req, res) => {
  const { id } = req.params; // receiver_id
  const giverId = req.user.id; // from auth middleware

  // Prevent self high-five
  if (parseInt(id) === giverId) {
    return res.status(400).json({ error: "You can't give props to yourself haha!" });
  }

  try {
    // Check if already high-fived
    const existing = await pool.query(
      'SELECT * FROM high_fives WHERE giver_id = $1 AND receiver_id = $2',
      [giverId, id]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'You already give props to this colleague!' });
    }

    // Start transaction
    await pool.query('BEGIN');

    // Update high-five count
    const updateResult = await pool.query(
      `UPDATE employee_profiles 
       SET high_five_count = high_five_count + 1 
       WHERE user_id = $1 
       RETURNING high_five_count`,
      [id]
    );

    // Record the high-five
    await pool.query(
      'INSERT INTO high_fives (giver_id, receiver_id) VALUES ($1, $2)',
      [giverId, id]
    );

    await pool.query('COMMIT');

    res.json({ 
      success: true, 
      high_five_count: updateResult.rows[0]?.high_five_count || 0,
      message: 'High-five sent! 🖐️'
    });
  } catch (error) {
    await pool.query('ROLLBACK');
    console.error('Error giving high-five:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get high-five count for an employee
const getHighFiveCount = async (req, res) => {
  const { id } = req.params;
  
  try {
    const result = await pool.query(
      'SELECT high_five_count FROM employee_profiles WHERE user_id = $1',
      [id]
    );
    res.json({ count: result.rows[0]?.high_five_count || 0 });
  } catch (error) {
    console.error('Error fetching high-five count:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get high-five leaderboard (top 10 most high-fived)
const getHighFiveLeaderboard = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.avatar_url,
              ep.first_name, ep.last_name, ep.department, ep.position,
              ep.hire_date,  -- Make sure this is included
              ep.gender, ep.avatar_config,
              ep.high_five_count
       FROM users u
       LEFT JOIN employee_profiles ep ON u.id = ep.user_id
       WHERE u.is_active = true AND ep.high_five_count > 0
       ORDER BY ep.high_five_count DESC
       LIMIT 20`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching high-five leaderboard:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Check if user already high-fived someone
const hasHighFived = async (req, res) => {
  const { id } = req.params;
  const giverId = req.user.id;

  try {
    const result = await pool.query(
      'SELECT * FROM high_fives WHERE giver_id = $1 AND receiver_id = $2',
      [giverId, id]
    );
    res.json({ hasHighFived: result.rows.length > 0 });
  } catch (error) {
    console.error('Error checking high-five:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get props leaderboard (all time)
const getPropsLeaderboard = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.avatar_url,
              ep.first_name, ep.last_name, ep.department, ep.position,
              ep.gender, ep.avatar_config,
              ep.props_count
       FROM users u
       LEFT JOIN employee_profiles ep ON u.id = ep.user_id
       WHERE u.is_active = true AND ep.props_count > 0
       ORDER BY ep.props_count DESC
       LIMIT 20`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching props leaderboard:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Save the employee's customized Jonna avatar config.
// Only whitelisted DiceBear option keys are stored, so the config can never
// be used to inject arbitrary query parameters into the avatar URL.
const AVATAR_CONFIG_ALLOWED_KEYS = new Set([
  "seed", "size", "flip", "scale", "borderRadius", "rotate", "translateX", "translateY",
  "bustVariant", "bustProbability",
  "clothesVariant", "clothesProbability", "clothesGraphicVariant", "clothesGraphicProbability",
  "detailsVariant", "detailsProbability",
  "earringsVariant", "earringsProbability",
  "eyebrowsVariant", "eyebrowsProbability",
  "eyesVariant", "eyesProbability",
  "facialHairVariant", "facialHairProbability",
  "glassesVariant", "glassesProbability",
  "hairVariant", "hairProbability",
  "headVariant", "headProbability",
  "hearingAidVariant", "hearingAidProbability",
  "mouthVariant", "mouthProbability",
  "noseVariant", "noseProbability",
  "backgroundColor", "backgroundColorFill", "backgroundColorFillStops", "backgroundColorAngle", "backgroundColorOrder",
  "accentColor", "accentColorFill", "accentColorFillStops", "accentColorAngle", "accentColorOrder",
  "clothesColor", "clothesColorFill", "clothesColorFillStops", "clothesColorAngle", "clothesColorOrder",
  "earringsColor", "earringsColorFill", "earringsColorFillStops", "earringsColorAngle", "earringsColorOrder",
  "glassesColor", "glassesColorFill", "glassesColorFillStops", "glassesColorAngle", "glassesColorOrder",
  "hairColor", "hairColorFill", "hairColorFillStops", "hairColorAngle", "hairColorOrder",
  "headwearColor", "headwearColorFill", "headwearColorFillStops", "headwearColorAngle", "headwearColorOrder",
  "hearingAidColor", "hearingAidColorFill", "hearingAidColorFillStops", "hearingAidColorAngle", "hearingAidColorOrder",
  "inkColor", "inkColorFill", "inkColorFillStops", "inkColorAngle", "inkColorOrder",
  "skinColor", "skinColorFill", "skinColorFillStops", "skinColorAngle", "skinColorOrder",
]);

const ALLOWED_GENDERS = ["male", "female", "prefer_not_to_say"];

const updateAvatarConfig = async (req, res) => {
  const userId = req.user.id;
  const { avatar_config, gender } = req.body;

  if (avatar_config !== undefined && avatar_config !== null) {
    if (typeof avatar_config !== "object" || Array.isArray(avatar_config)) {
      return res.status(400).json({ error: "avatar_config must be an object" });
    }
    const invalidKeys = Object.keys(avatar_config).filter(
      (key) => !AVATAR_CONFIG_ALLOWED_KEYS.has(key)
    );
    if (invalidKeys.length > 0) {
      return res
        .status(400)
        .json({ error: `Unsupported avatar config keys: ${invalidKeys.join(", ")}` });
    }
  }

  // gender is optional; when provided it must be one of the allowed values or empty
  let normalizedGender;
  if (gender !== undefined) {
    if (gender === null || gender === "") {
      normalizedGender = null;
    } else if (typeof gender === "string" && ALLOWED_GENDERS.includes(gender)) {
      normalizedGender = gender;
    } else {
      return res.status(400).json({ error: "Invalid gender value" });
    }
  }

  try {
    // Build the update dynamically so we only touch the fields that were sent.
    const sets = ["updated_at = CURRENT_TIMESTAMP"];
    const values = [userId];
    if (avatar_config !== undefined) {
      values.push(avatar_config ?? null);
      sets.push(`avatar_config = $${values.length}`);
    }
    if (gender !== undefined) {
      values.push(normalizedGender);
      sets.push(`gender = $${values.length}`);
    }

    const result = await pool.query(
      `UPDATE employee_profiles
       SET ${sets.join(", ")}
       WHERE user_id = $1
       RETURNING avatar_config, gender`,
      values
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Employee profile not found" });
    }
    res.json({
      success: true,
      avatar_config: result.rows[0].avatar_config,
      gender: result.rows[0].gender,
    });
  } catch (error) {
    console.error("Error saving avatar config:", error);
    res.status(500).json({ error: "Could not save avatar config. Please try again." });
  }
};

// Get today's work anniversaries
const getTodayAnniversaries = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        u.id, 
        u.avatar_url,
        ep.first_name, 
        ep.last_name, 
        ep.position,
        ep.department,
        ep.employee_code,
        ep.hire_date,
        ep.gender,
        ep.avatar_config,
        EXTRACT(YEAR FROM AGE(CURRENT_DATE, ep.hire_date)) as years_at_company
      FROM users u
      LEFT JOIN employee_profiles ep ON u.id = ep.user_id
      WHERE u.is_active = true 
        AND ep.hire_date IS NOT NULL
        AND u.role = 'employee'
        AND EXTRACT(MONTH FROM ep.hire_date) = EXTRACT(MONTH FROM CURRENT_DATE)
        AND EXTRACT(DAY FROM ep.hire_date) = EXTRACT(DAY FROM CURRENT_DATE)
      ORDER BY ep.first_name
    `);
    
    // Add formatted anniversary text
    const anniversaries = result.rows.map(ann => ({
      ...ann,
      anniversary_text: `${ann.years_at_company} year${ann.years_at_company !== 1 ? 's' : ''}`,
      celebration_emoji: ann.years_at_company >= 10 ? '💎' : ann.years_at_company >= 5 ? '🏆' : '⭐'
    }));
    
    res.json({ 
      success: true,
      anniversaries: anniversaries,
      count: anniversaries.length
    });
  } catch (error) {
    console.error('Error fetching today\'s anniversaries:', error);
    res.status(500).json({ error: 'Server error' });
  }
};


module.exports = {
  getEmployees,
  getEmployeeById,
  getEmployeeByCode,   
  createEmployee,
  updateEmployee,
  updateProfile,
  updateAboutMe,
  deleteEmployee,
  resetEmployeePassword,  
  getDepartments,
  getEmployeeStats,
  getDepartmentDistribution,
  getUpcomingBirthdays,
  getTodayBirthdays,
   getBirthdayComments,
  addBirthdayComment,
  deleteBirthdayComment,
  getEmployeeDirectory,
   giveHighFive,
  getHighFiveCount,
  getHighFiveLeaderboard,
  hasHighFived,
  getPropsLeaderboard,
  getTodayAnniversaries,
  updateAvatarConfig
};