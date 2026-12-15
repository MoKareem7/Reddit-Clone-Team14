import mongoose from "mongoose";

const textField = {
    type: String,
    cast: false,
    trim: true
};

const optionalTextField = {
    ...textField,
    allowNull: false,
    default: ""
};

const communitySchema = new mongoose.Schema(
    {
        name: {
            ...textField,
            required: true,
            lowercase: true,
            minlength: 3,
            maxlength: 30,
            match: /^[a-z0-9_]+$/,
            unique: true
        },

        description: {
            ...optionalTextField,
            maxlength: 500
        },

        creatorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        iconUrl: {
            ...optionalTextField
        },

        bannerUrl: {
            ...optionalTextField
        }
    },
    {
        timestamps: true
    }
);


// Find communities created by a particular user
communitySchema.index({
    creatorId: 1,
    createdAt: -1
});


const Community = mongoose.model(
    "Community",
    communitySchema,
    "communities"
);

export default Community;