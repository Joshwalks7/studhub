const homePage = (req, res) => {
    res.render("home", {
        title: "Home"
    });
}

const showErrorPage = (req, res) => {
    const err = new Error('Hey! Looks like you found my test error page');
    err.status = 500;
    next(err);
}

export { homePage, showErrorPage };