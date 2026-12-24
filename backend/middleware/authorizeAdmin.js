
const authorizeAdmin = (req, res, next) => {

    // Check whether the authenticated user is an administrator
    if (!req.user || req.user.role !== "admin") {

        return res.status(403).json({
            success: false,
            message: "Access denied. Administrator privileges required."
        });

    }

    // Allow administrators to continue
    next();

};

module.exports = authorizeAdmin;
