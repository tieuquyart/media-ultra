import { RequestHandler } from "express";
import { UserService, CreateUserData, UpdateUserData, LoginCredentials } from "../services/userService.js";
import { DatabaseError } from "../db.js";
import { z } from "zod";

// Validation schemas
const CreateUserSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(['admin', 'moderator', 'viewer'])
});

const UpdateUserSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  role: z.enum(['admin', 'moderator', 'viewer']).optional(),
  status: z.enum(['active', 'inactive', 'suspended']).optional()
});

const LoginSchema = z.object({
  email: z.string().email("Valid email is required"),
  password: z.string().min(1, "Password is required")
});

// Get all users
export const getUsers: RequestHandler = async (req, res) => {
  try {
    const { role, status, search } = req.query;
    
    const users = await UserService.getAllUsers({
      role: role as string,
      status: status as string,
      search: search as string
    });
    
    res.json({ success: true, data: users });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Get user by ID
export const getUserById: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ success: false, error: 'User ID is required' });
    }
    
    const user = await UserService.getUserById(id);
    
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    res.json({ success: true, data: user });
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Create new user
export const createUser: RequestHandler = async (req, res) => {
  try {
    const validationResult = CreateUserSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed', 
        details: validationResult.error.errors 
      });
    }
    
    const userData: CreateUserData = validationResult.data;
    const user = await UserService.createUser(userData);
    
    res.status(201).json({ success: true, data: user });
  } catch (error) {
    console.error('Create user error:', error);
    if (error instanceof DatabaseError && error.message.includes('Email already exists')) {
      return res.status(409).json({ success: false, error: 'Email already exists' });
    }
    
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Update user
export const updateUser: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ success: false, error: 'User ID is required' });
    }
    
    const validationResult = UpdateUserSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed', 
        details: validationResult.error.errors 
      });
    }
    
    const userData: UpdateUserData = validationResult.data;
    const user = await UserService.updateUser(id, userData);
    
    res.json({ success: true, data: user });
  } catch (error) {
    console.error('Update user error:', error);
    if (error instanceof DatabaseError && error.message === 'User not found') {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Delete user
export const deleteUser: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ success: false, error: 'User ID is required' });
    }
    
    await UserService.deleteUser(id);
    
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Login user
export const loginUser: RequestHandler = async (req, res) => {
  try {
    const validationResult = LoginSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed', 
        details: validationResult.error.errors 
      });
    }
    
    const credentials: LoginCredentials = validationResult.data;
    const authResult = await UserService.authenticateUser(credentials);
    
    res.json({ success: true, data: authResult });
  } catch (error) {
    console.error('Login error:', error);
    if (error instanceof DatabaseError && 
        (error.message.includes('Invalid credentials') || error.message.includes('Account is not active'))) {
      return res.status(401).json({ success: false, error: error.message });
    }
    
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
};

// Get user statistics
export const getUserStats: RequestHandler = async (req, res) => {
  try {
    const stats = await UserService.getUserStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Verify token (middleware-like endpoint)
export const verifyUserToken: RequestHandler = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'No token provided' });
    }
    
    const token = authHeader.substring(7);
    const user = await UserService.verifyToken(token);
    
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid token' });
    }
    
    res.json({ success: true, data: user });
  } catch (error) {
    console.error('Verify token error:', error);
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
};
