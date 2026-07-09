const express = require("express");
const app = express();
const path = require("path")
const PORT = 3000;

//librerias para cookies (npm install cookie-parser)
const cookieParser = require("cookie-parser");
//libreria para sesiones (npm install express-session)
const session = require("express-session");

//paso de página estáticas de la carpeta public
app.use(express.static(path.join(__dirname, "public")))

app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));

//tratamiento cookies
app.use(cookieParser());

//tratammiento session
app.use(session({
    secret: "clave para sesiones",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        maxAge: 1000 * 60 * 30
    }
}));

app.use((req, res, next) => {
    const ms = 10000; //10s
    const timer = setTimeout(() => {
        //si no hay respuesta, para saber que no hay respuesta es que no existe un header q siempre se envía
        //si en 10s no hay respuesta pasa a ejecutarse el if
        if (!res.headersSent) {
            console.warn("Tiempo de espera agotado");
            //tipo de error 408 pertenece al tiempo agotado
            res.status(408).send("Tiempo de espera agotado");
        }
    }, ms);
    //ante el evento pasado como primer parametro ajecutará el segundo como parametro
    //limpiamos el timer para que no siga en bucle
    res.once("finish", () => clearTimeout(timer));
    //en caso de q cliente cierre navegador antes de los 10s, así el servidor no quedará funcionando
    // en memoria y ya no enviará nada. Así evitamos que el servidor se quede pillado
    res.once("close", () => clearTimeout(timer));
    //llamada a continuar para que no siga intentando enviar una resouesta y haga otra cosa
    next();
});

//****** REGISTRO ***************//
app.get("/form-registro", (req, res) => {
    res.render("form-registro", {
        nombre: " ",
        email: " ",
        edad: " ",
        ciudad: " ",
        intereses: []
    });
});

app.post("/form-registro", (req, res) => {
    const nombre = req.body.nombre;
    const email = req.body.email;
    const edad = req.body.edad;
    const ciudad = req.body.ciudad;

    let intereses = req.body.intereses || [];
    if (!Array.isArray(intereses)) { intereses = [intereses] };

    let errores = [];
    if (!nombre || nombre.trim().length < 2) {
        errores.push("El nombre debe contener mas de 1 caracter");
    }
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
        errores.push("El formato del correo electrónico es inválido");
    }
    if (!edad || edad <= 0) {
        errores.push("La edad tiene que ser mayor a 0")
    }
    //si ha habido arrores
    if (errores.length) {
        return res.status(400).render("form-registro", { nombre, email, edad, ciudad, intereses, errores });
    }
    //guardarlo en una cookie
    res.cookie("resultado", email, {
        httpOnly: true,
        maxAge: 1000 * 60 * 60 //
    });
    //si no ha habido errores, guardarlo en una “base de datos” JSON en /data/usuarios.json.
    res.render("resultado", {
        nombre,
        email,
        edad: edad || null,
        ciudad,
        intereses
    });
});
/* ---------------------------------------------*/

//****** LOGIN
//si hay usuario me permite continuar con next, si no lo hay me lleva a login para logearme
function requireAuth(req, res, next) {
    if (req.session.user) return next();
    res.redirect("/login");
}

app.get("/login", (req, res) => {
    res.render("login", { error: null });
});
app.post("/login", (req, res) => {
    const { usuario, password } = req.body;
    const emailEnCookie = req.cookies.resultado;
    if (usuario === emailEnCookie && password.length > 4) {
        req.session.user = { nombre: usuario }; //guardado en sesion
        return res.redirect("/perfil");
    }
    res.status(401).render("login", { error: "Usuario incorrecto. Si no tienes usuario, registrate previamente" });
});
/* ---------------------------------------------*/

//****** PERFIL ******//
app.get("/perfil", requireAuth, (req, res) => {
    const user = req.session.user;
    res.render("perfil", { user });
});
/* ---------------------------------------------*/

//****** LOGOUT *****//
app.post("/logout", (req, res) => {
    req.session.destroy(() => {
        res.redirect("/login");
    });
});
/* ---------------------------------------------*/

//****** PREFERENCIAS tema (claro || oscuro)
app.get('/preferencias', (req, res) => {
    // Buscamos la cookie. Si no existe, por defecto es 'oscuro'
    const preferencia = req.cookies.preferencia || 'oscuro';
    res.render('preferencias', { preferencia });
});

app.post('/preferencias', (req, res) => {
    const nuevoTema = req.body.tema;

    if (nuevoTema) {
        // Creamos la cookie con la elección del usuario
        res.cookie('preferencia', nuevoTema, {
            httpOnly: true,
            maxAge: 1000 * 60 * 60 * 24 // 1 día
        });
    }
    // Redirigimos a la misma página para que se aplique el cambio
    res.redirect('/preferencias');
});

app.get('/borrar-preferencias', (req, res) => {
    res.clearCookie('preferencia');
    res.redirect('/preferencias');
});
/* ---------------------------------------------*/

//****** SESIONES *****/
app.get('/sesiones', (req, res) => {
    res.render("sesiones", { sesion: [] });
});
// RUTA POST: Recibe la selección
app.post('/sesiones', (req, res) => {
    let sesion = req.body.sesion || [];

    if (!Array.isArray(sesion)) { sesion = [sesion] };

    // carrito
    res.render('carrito', { sesion: sesion });
});

app.listen(PORT, () => {
    console.log(`Servidor escuchando en el puerto ${PORT}`);
});