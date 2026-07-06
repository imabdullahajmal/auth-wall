import { verifyToken } from '../utils/jwt.js';
import User from '../models/User.js';


export const protect = async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = verifyToken(token);

            if (decoded) {
                req.user = await User.findById(decoded.userId).select('-password');
                console.log(req.user)
            }
        } catch (error) {
            console.error(error);
        }
    }

    if (!token || !req.user) {
        return res.status(401).json({ message: 'Not authorized to access this route' });
    }
    next();
};