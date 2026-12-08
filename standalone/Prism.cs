using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace PrismStandalone {
    public sealed class PrismWindow : Form {
        private readonly TextBox activity;
        private readonly Label connection;
        private readonly Label usage;
        private readonly NotifyIcon tray;
        private Process backend;
        private bool closing;
        private readonly string root = AppDomain.CurrentDomain.BaseDirectory;
        private readonly string data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prism for Codex", "Standalone");
        public PrismWindow() {
            Text = "Prism for Codex · 独立版预览"; Width = 690; Height = 470;
            MinimumSize = new Size(620, 420); StartPosition = FormStartPosition.CenterScreen;
            Font = new Font("Microsoft YaHei UI", 10F); BackColor = Color.FromArgb(22, 24, 30); ForeColor = Color.WhiteSmoke;
            var layout = new TableLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(22), RowCount = 7, ColumnCount = 1 };
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 48));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 44));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 42));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 48));
            layout.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 44));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 35));
            layout.Controls.Add(new Label { Text = "PRISM FOR CODEX", Dock = DockStyle.Fill, Font = new Font("Segoe UI", 22F, FontStyle.Bold) }, 0, 0);
            connection = new Label { Text = "正在启动 Prism…", Dock = DockStyle.Fill }; layout.Controls.Add(connection, 0, 1);
            usage = new Label { Text = "内置本地用量采集 · 无需 CodexBar / Tweaks", Dock = DockStyle.Fill }; layout.Controls.Add(usage, 0, 2);
            var buttons = new FlowLayoutPanel { Dock = DockStyle.Fill };
            buttons.Controls.Add(Button("启动 / 连接 Codex", delegate { Send("connect"); }));
            buttons.Controls.Add(Button("刷新用量", delegate { Send("scan"); }));
            buttons.Controls.Add(Button("停止视觉增强", delegate { Send("pause"); }));
            layout.Controls.Add(buttons, 0, 3);
            activity = new TextBox { Dock = DockStyle.Fill, Multiline = true, ReadOnly = true, ScrollBars = ScrollBars.Vertical,
                BackColor = Color.FromArgb(30, 33, 40), ForeColor = Color.Gainsboro, BorderStyle = BorderStyle.FixedSingle };
            layout.Controls.Add(activity, 0, 4);
            var tools = new FlowLayoutPanel { Dock = DockStyle.Fill };
            tools.Controls.Add(Button("价格与数据目录", delegate { Directory.CreateDirectory(data); Process.Start("explorer.exe", "\"" + data + "\""); }));
            tools.Controls.Add(Button("导入已有参考价", delegate { Send("import-prices"); }));
            tools.Controls.Add(Button("使用说明", delegate { Process.Start(new ProcessStartInfo(Path.Combine(root, "START-HERE.md")) { UseShellExecute = true }); }));
            tools.Controls.Add(Button("退出 Prism", delegate { Exit(); }));
            layout.Controls.Add(tools, 0, 5);
            layout.Controls.Add(new Label { Text = "关闭窗口会留在托盘；退出 Prism 会撤销增强，保留 Codex 与壁纸设置。", Dock = DockStyle.Fill, Font = new Font("Microsoft YaHei UI", 8.5F) }, 0, 6);
            Controls.Add(layout);
            var menu = new ContextMenuStrip();
            menu.Items.Add("打开 Prism", null, delegate { Show(); WindowState=FormWindowState.Normal; Activate(); });
            menu.Items.Add("刷新用量", null, delegate { Send("scan"); });
            menu.Items.Add("退出 Prism", null, delegate { Exit(); });
            tray = new NotifyIcon { Text="Prism for Codex", Icon=SystemIcons.Application, Visible=true, ContextMenuStrip=menu };
            tray.DoubleClick += delegate { Show(); WindowState=FormWindowState.Normal; Activate(); };
            FormClosing += delegate(object sender, FormClosingEventArgs e) { if (!closing) { e.Cancel=true; Hide(); } };
            Shown += delegate { StartBackend(); };
        }
        private Button Button(string text, EventHandler handler) {
            var button = new Button { Text=text, AutoSize=true, Height=34, FlatStyle=FlatStyle.Flat,
                BackColor=Color.FromArgb(42, 48, 62), ForeColor=Color.WhiteSmoke, Padding=new Padding(8, 2, 8, 2) };
            button.Click += handler; return button;
        }
        private void StartBackend() {
            try {
                backend = new Process();
                backend.StartInfo = new ProcessStartInfo(Path.Combine(root, "runtime", "node.exe"), "\"" + Path.Combine(root, "app", "host.cjs") + "\"") {
                    UseShellExecute=false, CreateNoWindow=true, RedirectStandardInput=true, RedirectStandardOutput=true, RedirectStandardError=true,
                    WorkingDirectory=root, StandardOutputEncoding=Encoding.UTF8, StandardErrorEncoding=Encoding.UTF8 };
                backend.OutputDataReceived += delegate(object sender, DataReceivedEventArgs e) { if (e.Data!=null) Receive(e.Data); };
                backend.ErrorDataReceived += delegate { };
                backend.EnableRaisingEvents=true;
                backend.Exited += delegate { Receive("{\"kind\":\"stopped\",\"message\":\"Prism 后台已停止。\"}"); };
                backend.Start(); backend.BeginOutputReadLine(); backend.BeginErrorReadLine();
            } catch { MessageBox.Show("Prism 后台无法启动，请确认 runtime/node.exe 与 app/ 文件夹完整。", Text); }
        }
        private void Receive(string line) {
            if (closing || IsDisposed || !IsHandleCreated) return;
            try {
                var value = new JavaScriptSerializer().Deserialize<System.Collections.Generic.Dictionary<string, object>>(line);
                string message = Convert.ToString(value["message"]), kind=Convert.ToString(value["kind"]);
                BeginInvoke((MethodInvoker)delegate {
                    if (kind=="usage") usage.Text=message; else connection.Text=message;
                    activity.AppendText(DateTime.Now.ToString("HH:mm:ss") + "  " + message + Environment.NewLine);
                    if (activity.TextLength>20000) activity.Text=activity.Text.Substring(activity.TextLength-10000);
                });
            } catch { }
        }
        private void Send(string action) {
            try { if (backend!=null && !backend.HasExited) { backend.StandardInput.WriteLine("{\"action\":\""+action+"\"}"); backend.StandardInput.Flush(); } }
            catch { }
        }
        private void Exit() {
            closing=true; Send("exit");
            try { if (backend!=null && !backend.HasExited && !backend.WaitForExit(5000)) backend.Kill(); } catch { }
            tray.Visible=false; tray.Dispose(); Application.Exit();
        }
        [STAThread] public static void Main(string[] args) {
            bool created;
            using (var mutex = new Mutex(true, "Local\\PrismForCodexStandalone", out created)) {
                if (!created) { MessageBox.Show("Prism 已在运行，请从系统托盘打开。", "Prism for Codex"); return; }
                Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false); Application.Run(new PrismWindow());
            }
        }
    }
}
