import db from "../db.js";

const getAllApplications = async () => {
    const result = await db.query(
        `
        SELECT
            sa.id AS application_id,
            sa.user_id,
            u.name,
            u.email,
            sa.description,
            sa.status,
            sa.reviewed_by,
            sa.reviewed_at,
            sa.created_at,
            sa.updated_at
        FROM seller_applications AS sa
        JOIN users AS u
            ON u.id = sa.user_id
        ORDER BY
            CASE WHEN sa.status = 'pending' THEN 0 ELSE 1 END,
            sa.created_at DESC
        `
    );

    return result.rows;
};

const getAllUsers = async () => {

}

const getAllComments = async () => {
    
}

const editUser = async (userId) => {

}

const deleteUser = async (userId) => {

}

const updateApplication = async () => {

}

const updateComment = async () => {

}

const deleteComment = async () => {

}

export { 
    getAllApplications, 
    getAllUsers, 
    getAllComments, 
    editUser, 
    deleteUser, 
    updateApplication, 
    updateComment, 
    deleteComment 
};
