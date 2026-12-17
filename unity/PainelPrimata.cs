// PainelPrimata.cs — avisa o servidor do Primal TD que o jogo foi aberto hoje.
//
// COMO USAR: copie este arquivo para a pasta Assets/_Project/Scripts/Core/ do projeto Unity.
// Não precisa colocar em nenhuma cena: ele se liga sozinho quando o jogo abre.
// Depois de publicar o servidor, troque o endereço em URL_SERVIDOR abaixo.
//
// O que ele envia: um código aleatório do jogador (criado na primeira vez), o apelido
// (se o jogo informar) e a versão do jogo. Nada de e-mail, senha, GPS ou o que a pessoa fez.
// A cidade aproximada é descoberta pelo próprio servidor, pelo endereço de internet.

using System;
using System.Collections;
using UnityEngine;
using UnityEngine.Networking;

namespace TD.Painel
{
    public sealed class PainelPrimata : MonoBehaviour
    {
        // Troque pelo endereço do servidor depois de publicar (passo 6 do LEIA-ME).
        const string URL_SERVIDOR = "https://primal-td-api.SEU-USUARIO.workers.dev";

        const string CHAVE_ID = "PrimalTD.PainelPrimata.JogadorId";
        const string CHAVE_APELIDO = "PrimalTD.PainelPrimata.Apelido";
        const float MINIMO_ENTRE_AVISOS = 30 * 60; // no máximo um aviso a cada 30 minutos

        /// <summary>true se o Painel Primata baniu este jogador.</summary>
        public static bool Banido { get; private set; }

        /// <summary>Motivo do ban escrito pelo administrador (ou null).</summary>
        public static string MotivoBan { get; private set; }

        /// <summary>Avisado quando o servidor responde se o jogador está banido ou não.</summary>
        public static event Action<bool, string> StatusAtualizado;

        static PainelPrimata instancia;
        float ultimoAviso = -9999f;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Ligar()
        {
            if (instancia != null) return;
            var objeto = new GameObject("PainelPrimata");
            objeto.hideFlags = HideFlags.HideInHierarchy;
            DontDestroyOnLoad(objeto);
            instancia = objeto.AddComponent<PainelPrimata>();
        }

        /// <summary>Chame quando o jogador escolher ou mudar o apelido (ex.: tela "Seu apelido").</summary>
        public static void DefinirApelido(string apelido)
        {
            PlayerPrefs.SetString(CHAVE_APELIDO, apelido ?? "");
            PlayerPrefs.Save();
        }

        static string JogadorId()
        {
            var id = PlayerPrefs.GetString(CHAVE_ID, "");
            if (string.IsNullOrEmpty(id))
            {
                id = Guid.NewGuid().ToString(); // código aleatório, não identifica a pessoa
                PlayerPrefs.SetString(CHAVE_ID, id);
                PlayerPrefs.Save();
            }
            return id;
        }

        void Start() => Avisar();

        // Também avisa quando o jogador volta para a janela do jogo (ex.: no dia seguinte).
        void OnApplicationFocus(bool comFoco)
        {
            if (comFoco) Avisar();
        }

        void Avisar()
        {
            if (Time.realtimeSinceStartup - ultimoAviso < MINIMO_ENTRE_AVISOS) return;
            ultimoAviso = Time.realtimeSinceStartup;
            StartCoroutine(EnviarAbertura());
        }

        [Serializable]
        class Pedido { public string id; public string apelido; public string versao; }

        [Serializable]
        class Resposta { public bool ok; public bool banido; public string motivo; }

        IEnumerator EnviarAbertura()
        {
            var apelido = PlayerPrefs.GetString(CHAVE_APELIDO, "");
            var corpo = JsonUtility.ToJson(new Pedido
            {
                id = JogadorId(),
                apelido = string.IsNullOrWhiteSpace(apelido) ? null : apelido,
                versao = Application.version,
            });

            using (var req = new UnityWebRequest(URL_SERVIDOR + "/jogo/abertura", UnityWebRequest.kHttpVerbPOST))
            {
                req.uploadHandler = new UploadHandlerRaw(System.Text.Encoding.UTF8.GetBytes(corpo));
                req.downloadHandler = new DownloadHandlerBuffer();
                req.SetRequestHeader("Content-Type", "application/json");
                req.timeout = 10;
                yield return req.SendWebRequest();

                // Sem internet ou servidor fora do ar: o jogo continua normalmente.
                if (req.result != UnityWebRequest.Result.Success) yield break;

                Resposta resposta = null;
                try { resposta = JsonUtility.FromJson<Resposta>(req.downloadHandler.text); } catch { }
                if (resposta == null) yield break;

                Banido = resposta.banido;
                MotivoBan = resposta.banido ? resposta.motivo : null;
                StatusAtualizado?.Invoke(Banido, MotivoBan);
            }
        }
    }
}
