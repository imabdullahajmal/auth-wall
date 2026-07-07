import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 50
        },
        email: {
            type: String,
            required: true,
            trim: true,
            maxlength: 50,
            unique: true
        },
        password: {
            type: String,
            required: function(){return this.authProvider==='email'}
        },
        authProvider: {
            type: String,
            enum: ['email', 'google'],
            default: 'email'
        }
    }, { timestamps: true }
);

const User = mongoose.model("User", userSchema);
export default User;