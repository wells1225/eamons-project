using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

internal static class Launcher
{
    private static readonly string[] Files = {
        "index.html", "styles.css", "lab.js",
        "lessons/diffie-hellman.js", "lessons/rsa.js",
        "lessons/ecc.js", "lessons/curve-view.js",
        "assets/icon.svg", "assets/alice.svg", "assets/bob.svg"
    };

    private static string Extract()
    {
        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        if (String.IsNullOrEmpty(local))
            throw new IOException("Windows could not find your local app data folder.");

        string folder = Path.Combine(local, "EamonsCipherLab", Guid.NewGuid().ToString("N"));
        Assembly lab = Assembly.GetExecutingAssembly();
        foreach (string name in Files)
        {
            string path = Path.Combine(folder, name.Replace('/', Path.DirectorySeparatorChar));
            Directory.CreateDirectory(Path.GetDirectoryName(path));
            using (Stream source = lab.GetManifestResourceStream(name))
            {
                if (source == null)
                    throw new InvalidDataException("Missing embedded file: " + name);
                using (Stream output = File.Open(path, FileMode.CreateNew, FileAccess.Write))
                    source.CopyTo(output);
            }
        }
        return Path.Combine(folder, "index.html");
    }

    [STAThread]
    private static int Main(string[] args)
    {
        bool smoke = args.Length == 1 && args[0] == "--smoke-test";
        string page = null;
        try
        {
            if (args.Length != 0 && !smoke)
                throw new ArgumentException("Run the lab without arguments or use --smoke-test.");

            page = Extract();
            if (smoke)
                Console.WriteLine(page);
            else
                Process.Start(new ProcessStartInfo(page) { UseShellExecute = true });
            return 0;
        }
        catch (Exception error)
        {
            string message = page == null
                ? "Could not prepare the offline lab."
                : "Could not start your browser. Open this file in a browser:\n" + page;
            message += "\n\n" + error.Message;
            if (smoke || args.Length != 0)
                Console.Error.WriteLine(message);
            else
                MessageBox.Show(message, "Eamon's Cipher Lab", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}
