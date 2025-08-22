import { Request, Response, NextFunction } from 'express';
import { User, IUser } from '../models/users';
import jwt, { SignOptions } from 'jsonwebtoken';
import crypto from 'crypto';
import { promisify } from 'util';
import AppError from '../utils/appError';

const signToken = (id: string): string => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET is not defined');
    }
    
    return jwt.sign({ id }, secret, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    } as any);
};

const createSendToken = (user: IUser, statusCode: number, res: Response) => {
    const token = signToken(user._id.toString());
    const cookieOptions = {
        expires: new Date(
            Date.now() + 
            (parseInt(process.env.JWT_COOKIE_EXPIRES || '7') * 24 * 60 * 60 * 1000)
        ),
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production'
    };

    res.cookie('jwt', token, cookieOptions);

    // Remove password from output
    (user.password as any) = undefined;

    res.status(statusCode).json({
        status: 'success',
        token,
        data: {
            user
        }
    });
};

export const signup = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const newUser = await User.create({
            name: req.body.name,
            email: req.body.email,
            password: req.body.password,
            role: req.body.role || 'User',
            department: req.body.department,
            position: req.body.position,
            phone: req.body.phone
        });

        // Generate JWT token
        createSendToken(newUser, 201, res);
    } catch (err) {
        next(err);
    }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body;

        // 1) Check if email and password exist
        if (!email || !password) {
            return next(new AppError('Please provide email and password!', 400));
        }

        // 2) Check if user exists && password is correct
        const user = await User.findOne({ email }).select('+password');

        if (!user || !(await user.comparePassword(password))) {
            return next(new AppError('Incorrect email or password', 401));
        }

        // 3) Update last login
        user.lastLogin = new Date(Date.now());
        await user.save({ validateBeforeSave: false });

        // 4) If everything ok, send token to client
        createSendToken(user, 200, res);
    } catch (err) {
        next(err);
    }
};

export const protect = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // 1) Getting token and check of it's there
        let token;
        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith('Bearer')
        ) {
            token = req.headers.authorization.split(' ')[1];
        } else if (req.cookies.jwt) {
            token = req.cookies.jwt;
        }

        if (!token) {
            return next(
                new AppError('You are not logged in! Please log in to get access.', 401)
            );
        }

        // 2) Verification token
        const decoded: any = await (promisify(jwt.verify) as any)(token, process.env.JWT_SECRET!);

        // 3) Check if user still exists
        const currentUser = await User.findById(decoded.id);
        if (!currentUser) {
            return next(
                new AppError('The user belonging to this token no longer exists.', 401)
            );
        }

        // 4) Check if user changed password after the token was issued
        if (currentUser.changedPasswordAfter(decoded.iat)) {
            return next(
                new AppError('User recently changed password! Please log in again.', 401)
            );
        }

        // GRANT ACCESS TO PROTECTED ROUTE
        (req as any).user = currentUser;
        res.locals.user = currentUser;
        next();
    } catch (err) {
        next(err);
    }
};

export const restrictTo = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        // roles ['admin', 'manager']. role='user'
        if (!roles.includes((req as any).user.role)) {
            return next(
                new AppError('You do not have permission to perform this action', 403)
            );
        }

        next();
    };
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // 1) Get user based on POSTed email
        const user = await User.findOne({ email: req.body.email });
        if (!user) {
            return next(new AppError('There is no user with that email address.', 404));
        }

        // 2) Generate the random reset token
        const resetToken = user.createPasswordResetToken();
        await user.save({ validateBeforeSave: false });

        // 3) Send it to user's email
        const resetURL = `${req.protocol}://${req.get('host')}/api/v1/users/resetPassword/${resetToken}`;

        const message = `Forgot your password? Submit a PATCH request with your new password and passwordConfirm to: ${resetURL}.\nIf you didn't forget your password, please ignore this email!`;

        // For now, just return the reset token (in production, send via email)
        res.status(200).json({
            status: 'success',
            message: 'Password reset token generated',
            resetToken // Remove this in production
        });
    } catch (err) {
        next(err);
    }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // 1) Get user based on the token
        const hashedToken = crypto
            .createHash('sha256')
            .update(req.params.token || '')
            .digest('hex');

        const user = await User.findOne({
            passwordResetToken: hashedToken,
            passwordResetExpires: { $gt: Date.now() }
        });

        // 2) If token has not expired, and there is user, set the new password
        if (!user) {
            return next(new AppError('Token is invalid or has expired', 400));
        }

        user.password = req.body.password;
        user.passwordResetToken = undefined as any;
        user.passwordResetExpires = undefined as any;
        await user.save();

        // 3) Update changedPasswordAt property for the user
        // 4) Log the user in, send JWT
        createSendToken(user, 200, res);
    } catch (err) {
        next(err);
    }
};

export const updatePassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // 1) Get user from collection
        const user = await User.findById((req as any).user.id).select('+password');

        // 2) Check if POSTed current password is correct
        if (!(await user?.comparePassword(req.body.passwordCurrent))) {
            return next(new AppError('Your current password is wrong.', 401));
        }

        // 3) If so, update password
        user!.password = req.body.password;
        await user!.save();

        // 4) Log user in, send JWT
        createSendToken(user!, 200, res);
    } catch (err) {
        next(err);
    }
};

// Default export for compatibility
export default {
    signup,
    login,
    protect,
    restrictTo,
    forgotPassword,
    resetPassword,
    updatePassword
};
