const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "ifconnect_chave_secreta_dev";

function autenticarToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res
      .status(401)
      .json({ error: "Acesso negado. Token não fornecido." });
  }

  jwt.verify(token, JWT_SECRET, (err, usuarioDecodificado) => {
    if (err) {
      return res.status(403).json({ error: "Token inválido ou expirado." });
    }
    req.usuario = usuarioDecodificado;
    next();
  });
}

function gerarToken(usuario) {
  return jwt.sign(
    {
      id: usuario.id,
      email_institucional: usuario.email_institucional,
      tipo_perfil: usuario.tipo_perfil,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

module.exports = { autenticarToken, gerarToken };