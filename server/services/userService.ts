import { executeQuery, executeTransaction, User, UserSchema, DatabaseError } from '../db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export interface CreateUserData {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'moderator' | 'viewer';
}

export interface UpdateUserData {
  name?: string;
  email?: string;
  role?: 'admin' | 'moderator' | 'viewer';
  status?: 'active' | 'inactive' | 'suspended';
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthToken {
  token: string;
  user: Omit<User, 'password_hash'>;
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const SALT_ROUNDS = 12;

export class UserService {
  // Get all users with optional filtering
  static async getAllUsers(filters?: {
    role?: string;
    status?: string;
    search?: string;
  }): Promise<User[]> {
    let query = `
      SELECT id, name, email, role, status, created_at, updated_at, last_login
      FROM users 
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.role && filters.role !== 'all') {
      query += ` AND role = $${paramIndex++}`;
      params.push(filters.role);
    }

    if (filters?.status && filters.status !== 'all') {
      query += ` AND status = $${paramIndex++}`;
      params.push(filters.status);
    }

    if (filters?.search) {
      query += ` AND (name ILIKE $${paramIndex++} OR email ILIKE $${paramIndex++})`;
      params.push(`%${filters.search}%`, `%${filters.search}%`);
    }

    query += ` ORDER BY created_at DESC`;

    const users = await executeQuery<User>(query, params);
    return users.map(user => UserSchema.parse(user));
  }

  // Get user by ID
  static async getUserById(id: string): Promise<User | null> {
    const query = `
      SELECT id, name, email, role, status, created_at, updated_at, last_login
      FROM users 
      WHERE id = $1
    `;
    const users = await executeQuery<User>(query, [id]);
    return users.length > 0 ? UserSchema.parse(users[0]) : null;
  }

  // Get user by email (for authentication)
  static async getUserByEmail(email: string): Promise<(User & { password_hash: string }) | null> {
    const query = `
      SELECT id, name, email, password_hash, role, status, created_at, updated_at, last_login
      FROM users 
      WHERE email = $1
    `;
    const users = await executeQuery<User & { password_hash: string }>(query, [email]);
    return users.length > 0 ? users[0] : null;
  }

  // Create new user
  static async createUser(userData: CreateUserData): Promise<User> {
    const hashedPassword = await bcrypt.hash(userData.password, SALT_ROUNDS);
    
    const query = `
      INSERT INTO users (name, email, password_hash, role, status)
      VALUES ($1, $2, $3, $4, 'active')
      RETURNING id, name, email, role, status, created_at, updated_at, last_login
    `;
    
    try {
      const users = await executeQuery<User>(query, [
        userData.name,
        userData.email,
        hashedPassword,
        userData.role
      ]);
      
      if (users.length === 0) {
        throw new DatabaseError('Failed to create user');
      }
      
      return UserSchema.parse(users[0]);
    } catch (error: any) {
      if (error.code === '23505') { // Unique constraint violation
        throw new DatabaseError('Email already exists');
      }
      throw error;
    }
  }

  // Update user
  static async updateUser(id: string, userData: UpdateUserData): Promise<User> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (userData.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(userData.name);
    }

    if (userData.email !== undefined) {
      fields.push(`email = $${paramIndex++}`);
      values.push(userData.email);
    }

    if (userData.role !== undefined) {
      fields.push(`role = $${paramIndex++}`);
      values.push(userData.role);
    }

    if (userData.status !== undefined) {
      fields.push(`status = $${paramIndex++}`);
      values.push(userData.status);
    }

    if (fields.length === 0) {
      throw new DatabaseError('No fields to update');
    }

    values.push(id);
    const query = `
      UPDATE users 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramIndex}
      RETURNING id, name, email, role, status, created_at, updated_at, last_login
    `;

    const users = await executeQuery<User>(query, values);
    if (users.length === 0) {
      throw new DatabaseError('User not found');
    }

    return UserSchema.parse(users[0]);
  }

  // Delete user
  static async deleteUser(id: string): Promise<boolean> {
    const query = `DELETE FROM users WHERE id = $1`;
    const result = await executeQuery(query, [id]);
    return true;
  }

  // Authenticate user
  static async authenticateUser(credentials: LoginCredentials): Promise<AuthToken> {
    const user = await this.getUserByEmail(credentials.email);
    
    if (!user) {
      throw new DatabaseError('Invalid credentials');
    }

    if (user.status !== 'active') {
      throw new DatabaseError('Account is not active');
    }

    const isPasswordValid = await bcrypt.compare(credentials.password, user.password_hash);
    
    if (!isPasswordValid) {
      throw new DatabaseError('Invalid credentials');
    }

    // Update last login
    await executeQuery(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
      [user.id]
    );

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    const { password_hash, ...userWithoutPassword } = user;
    
    return {
      token,
      user: userWithoutPassword
    };
  }

  // Verify JWT token
  static async verifyToken(token: string): Promise<User | null> {
    try {
      const payload = jwt.verify(token, JWT_SECRET) as any;
      return await this.getUserById(payload.userId);
    } catch (error) {
      return null;
    }
  }

  // Get user statistics
  static async getUserStats(): Promise<{
    total: number;
    active: number;
    admins: number;
    recentLogins: number;
  }> {
    const statsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN role = 'admin' THEN 1 END) as admins,
        COUNT(CASE WHEN last_login > CURRENT_TIMESTAMP - INTERVAL '24 hours' THEN 1 END) as recent_logins
      FROM users
    `;
    
    const result = await executeQuery<{
      total: string;
      active: string;
      admins: string;
      recent_logins: string;
    }>(statsQuery);
    
    const stats = result[0];
    return {
      total: parseInt(stats.total),
      active: parseInt(stats.active),
      admins: parseInt(stats.admins),
      recentLogins: parseInt(stats.recent_logins)
    };
  }
}
