const Homey = require("homey");
const crypto = require("crypto");
const https = require("https");

const algorithm = "aes-256-ctr";
const secretKey = Homey.env.SECRET;
const iv = crypto.randomBytes(16);

exports.sleep = async function (ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

exports.encrypt = function (text) {
    const secret = secretKey;
    const cipher = crypto.createCipheriv(algorithm, secret, iv);
    const encrypted = Buffer.concat([cipher.update(text), cipher.final()]);
    return `${iv.toString('hex')}+${encrypted.toString('hex')}`;
};

exports.decrypt = function (hash) {
    if(hash === null) {
         return hash;
    }

    const secret = secretKey;
    const splittedHash = hash.split('+');
    const decipher = crypto.createDecipheriv(algorithm, secret, Buffer.from(splittedHash[0], 'hex'));

    const decrpyted = Buffer.concat([decipher.update(Buffer.from(splittedHash[1], 'hex')), decipher.final()]);

    return decrpyted.toString();
};

exports.normalizeRemoteLines = function (text) {
    return text
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length && !line.startsWith('#'));
};

exports.fetchRemoteText = async function (fileName) {
    const REMOTE_TEXT_BASE_URL = 'https://raw.githubusercontent.com/martijnpoppen/com.eufylife.home/main';
    const url = `${REMOTE_TEXT_BASE_URL}/${fileName}`;

    return new Promise((resolve, reject) => {
        https
            .get(url, (response) => {
                if (response.statusCode && response.statusCode >= 400) {
                    response.resume();
                    reject(new Error(`Failed to fetch ${fileName}: ${response.statusCode}`));
                    return;
                }

                response.setEncoding('utf8');

                let body = '';
                response.on('data', (chunk) => {
                    body += chunk;
                });

                response.on('end', () => resolve(body));
            })
            .on('error', reject);
    });
};
