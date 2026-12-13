import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            unique: true,
        },
        fullName: {
            type: String,
            required: true,
        },
        password: {
            type: String,
            required: true,
        },
        googleSub: {type:String,unique:true,sparse:true},
        role: {type:String,enum:["user","admin"],default:"user"},
        pinnedChats: [{type:mongoose.Schema.Types.ObjectId,ref:"User"}],
        mutedChats: [{type:mongoose.Schema.Types.ObjectId,ref:"User"}],
        deletedChats: [{type:mongoose.Schema.Types.ObjectId,ref:"User"}],
        blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
        bio: { type: String, default: '', maxlength: 160 },
        profilePic: {
            type: String,
            default: '',
        },
        lastSeen: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }

);
userSchema.index({blockedUsers:1});
const User = mongoose.models.User || mongoose.model('User', userSchema);

export default User;